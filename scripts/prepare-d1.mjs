// 部署前自动创建并关联 D1：找到同名库就复用，没有就新建，然后把 database_id 写进当前工作区的 wrangler.toml。
// Cloudflare Workers Builds 会注入账号凭据，所以连接仓库后不需要用户手动执行 wrangler d1 create。
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const DEFAULT_CONFIG = fileURLToPath(new URL('../wrangler.toml', import.meta.url));
const PLACEHOLDER = 'REPLACE_WITH_YOUR_D1_DATABASE_ID';
const VALID_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function d1IdIsSet(value) {
  return typeof value === 'string' && value !== PLACEHOLDER && VALID_ID.test(value);
}

export function locateD1Block(lines) {
  let start = -1;
  for (let index = 0; index < lines.length; index++) {
    if (/^\s*\[\[d1_databases\]\]\s*$/.test(lines[index])) {
      start = index;
      break;
    }
  }
  if (start === -1) return null;
  let end = lines.length;
  for (let index = start + 1; index < lines.length; index++) {
    if (/^\s*\[/.test(lines[index])) {
      end = index;
      break;
    }
  }
  return { start, end };
}

export function parseD1Config(content) {
  const lines = String(content).split(/\r?\n/);
  const block = locateD1Block(lines);
  if (!block) return null;
  const info = { databaseName: '', databaseId: '', binding: '', idLine: -1 };
  for (let index = block.start + 1; index < block.end; index++) {
    let match = lines[index].match(/^\s*binding\s*=\s*"([^"]*)"/);
    if (match) info.binding = match[1];
    match = lines[index].match(/^\s*database_name\s*=\s*"([^"]*)"/);
    if (match) info.databaseName = match[1];
    match = lines[index].match(/^\s*database_id\s*=\s*"([^"]*)"/);
    if (match) {
      info.databaseId = match[1];
      info.idLine = index;
    }
  }
  return info;
}

export function patchDatabaseId(content, databaseId) {
  if (!d1IdIsSet(databaseId)) throw new Error('database_id 格式不正确');
  const newline = String(content).includes('\r\n') ? '\r\n' : '\n';
  const lines = String(content).split(/\r?\n/);
  const block = locateD1Block(lines);
  if (!block) throw new Error('wrangler.toml 缺少 [[d1_databases]] 配置');
  let lineIndex = -1;
  for (let index = block.start + 1; index < block.end; index++) {
    if (/^\s*database_id\s*=/.test(lines[index])) {
      lineIndex = index;
      break;
    }
  }
  if (lineIndex === -1) {
    lines.splice(block.start + 1, 0, `database_id = "${databaseId}"`);
  } else {
    const indent = (lines[lineIndex].match(/^\s*/) || [''])[0];
    lines[lineIndex] = `${indent}database_id = "${databaseId}"`;
  }
  return lines.join(newline);
}

function wrangler(args) {
  const binary = process.platform === 'win32' ? 'wrangler.cmd' : 'wrangler';
  try {
    return execFileSync(binary, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    if (error.code === 'ENOENT') {
      try {
        return execFileSync('npx', ['--no-install', 'wrangler', ...args], {
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
        });
      } catch (npxError) {
        throw enrichError(npxError);
      }
    }
    throw enrichError(error);
  }
}

function enrichError(error) {
  const stderr = String(error.stderr || '').trim();
  const stdout = String(error.stdout || '').trim();
  const message = stderr || stdout || error.message || '未知错误';
  const wrapped = new Error(message);
  wrapped.cause = error;
  return wrapped;
}

function cleanAnsi(text) {
  return String(text).replace(/\u001b\[[0-9;]*m/g, '');
}

function extractJson(text) {
  const raw = cleanAnsi(text).trim();
  try {
    return JSON.parse(raw);
  } catch {
    const start = raw.search(/[\[{]/);
    if (start === -1) throw new Error('无法解析 wrangler 输出：' + raw.slice(0, 200));
    return JSON.parse(raw.slice(start));
  }
}

function listDatabases() {
  const data = extractJson(wrangler(['d1', 'list', '--json']));
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.result)) return data.result;
  if (Array.isArray(data?.databases)) return data.databases;
  return [];
}

function databaseIdOf(item) {
  return String(item.uuid || item.database_id || item.id || '');
}

function createDatabase(name) {
  const args = ['d1', 'create', name];
  if (process.env.D1_LOCATION) args.push('--location', process.env.D1_LOCATION);
  const output = cleanAnsi(wrangler(args));
  const match = output.match(/database_id\s*=\s*"([0-9a-f-]{32,36})"/i)
    || output.match(/"uuid"\s*:\s*"([0-9a-f-]{32,36})"/i)
    || output.match(/\b([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/i);
  if (!match) throw new Error('D1 已创建，但没能从输出里解析出 database_id：\n' + output);
  return match[1];
}

function parseArgs(argv) {
  const options = { config: DEFAULT_CONFIG, check: false, ciOnly: false };
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === '--check') options.check = true;
    else if (arg === '--ci-only') options.ciOnly = true;
    else if (arg === '--config') options.config = resolve(argv[++index] || '');
    else if (arg.startsWith('--config=')) options.config = resolve(arg.slice('--config='.length));
    else throw new Error('未知参数：' + arg);
  }
  return options;
}

function isCloudBuild() {
  return Boolean(
    process.env.WORKERS_CI
    || process.env.CF_PAGES
    || (process.env.CI && process.env.CLOUDFLARE_ACCOUNT_ID),
  );
}

async function main() {
  // wrangler 的 [build] 也会在 dev/types 时执行；只有真正部署时才需要碰远程 D1
  const command = String(process.env.WRANGLER_COMMAND || '');
  if (command && command !== 'deploy' && command !== 'versions upload') {
    console.log(`当前命令是 ${command}，跳过 D1 自动关联。`);
    return;
  }

  const options = parseArgs(process.argv.slice(2));
  if (options.ciOnly && !isCloudBuild()) {
    console.log('非 Cloudflare 构建环境，跳过 D1 自动关联。');
    return;
  }
  const configPath = resolve(options.config);
  const content = readFileSync(configPath, 'utf8');
  const info = parseD1Config(content);
  if (!info) throw new Error('wrangler.toml 缺少 [[d1_databases]] 配置');

  if (d1IdIsSet(info.databaseId)) {
    console.log(`D1 已关联：${info.databaseName || '(未命名)'} / ${info.databaseId}`);
    return;
  }
  if (options.check) {
    console.error('D1 尚未关联，需要执行部署脚本或在 wrangler.toml 中填写 database_id。');
    process.exitCode = 1;
    return;
  }

  const name = info.databaseName || process.env.D1_DATABASE_NAME || 'short-url';
  console.log(`D1 尚未关联，正在查找数据库 ${name} ...`);
  let databases;
  try {
    databases = listDatabases();
  } catch (error) {
    throw new Error('无法访问 Cloudflare D1。请确认已执行 wrangler login，或在 Cloudflare Workers Builds 中运行。\n' + error.message);
  }

  let database = databases.find((item) => String(item.name || '') === name);
  let databaseId = database ? databaseIdOf(database) : '';
  if (!d1IdIsSet(databaseId)) {
    console.log(`没有找到 ${name}，正在自动创建 ...`);
    databaseId = createDatabase(name);
  }

  const patched = patchDatabaseId(content, databaseId);
  writeFileSync(configPath, patched, 'utf8');
  console.log(`D1 已自动关联：${name} / ${databaseId}`);
  console.log(`已将 database_id 写入 ${configPath}`);
}

const invokedDirectly = process.argv[1]
  && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (invokedDirectly) {
  main().catch((error) => {
    if (process.argv.includes('--ci-only')) {
      // 安装阶段拿不到凭据时不要阻断构建，交给后续 Deploy command 再试
      console.warn('D1 自动关联暂时未完成（不阻断安装）：' + error.message);
      return;
    }
    console.error('D1 自动关联失败：' + error.message);
    process.exitCode = 1;
  });
}
