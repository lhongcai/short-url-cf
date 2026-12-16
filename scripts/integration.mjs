// 端到端测试：用本机 python3 sqlite3 模拟 D1，直接调用 Worker 的 fetch
// 不依赖 wrangler / npm 安装。运行：node scripts/integration.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import worker from '../src/index.js';

const DB_FILE = '/tmp/opencode/short-url-worker-test-' + process.pid + '.db';
rmSync(DB_FILE, { force: true });

const PYTHON = `
import sys, json, sqlite3
req = json.load(sys.stdin)
conn = sqlite3.connect(req["db"])
conn.row_factory = sqlite3.Row
try:
    cur = conn.execute(req["sql"])
    if req["mode"] == "write":
        conn.commit()
        print(json.dumps({"changes": conn.total_changes, "lastRowId": cur.lastrowid or 0}))
    elif req["mode"] == "first":
        row = cur.fetchone()
        print(json.dumps({"row": dict(row) if row else None}, ensure_ascii=False))
    else:
        rows = [dict(r) for r in cur.fetchall()]
        print(json.dumps({"rows": rows}, ensure_ascii=False))
except Exception as exc:
    print(json.dumps({"error": str(exc)}, ensure_ascii=False))
    sys.exit(1)
`;

function runPython(payload) {
  const output = execFileSync('python3', ['-c', PYTHON], {
    input: JSON.stringify({ db: DB_FILE, ...payload }),
    encoding: 'utf8',
  });
  return JSON.parse(output);
}

function sqlLiteral(value) {
  if (value === undefined || value === null) return 'NULL';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL';
  if (typeof value === 'boolean') return value ? '1' : '0';
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function bindSql(sql, args) {
  let index = 0;
  return sql.replace(/\?/g, () => (index < args.length ? sqlLiteral(args[index++]) : 'NULL'));
}

class Statement {
  constructor(sql) {
    this.sql = sql;
    this.args = [];
  }
  bind(...args) {
    this.args = args;
    return this;
  }
  async first() {
    const result = runPython({ sql: bindSql(this.sql, this.args), mode: 'first' });
    if (result.error) throw new Error(result.error);
    return result.row;
  }
  async all() {
    const result = runPython({ sql: bindSql(this.sql, this.args), mode: 'all' });
    if (result.error) throw new Error(result.error);
    return { results: result.rows, success: true, meta: {} };
  }
  async run() {
    const result = runPython({ sql: bindSql(this.sql, this.args), mode: 'write' });
    if (result.error) throw new Error(result.error);
    return {
      success: true,
      meta: { changes: result.changes, last_row_id: result.lastRowId },
      results: [],
    };
  }
}

const DB = {
  prepare(sql) {
    return new Statement(sql);
  },
  async batch(statements) {
    const results = [];
    for (const statement of statements) {
      const isRead = /^\s*(SELECT|WITH)\b/i.test(statement.sql);
      results.push(isRead ? await statement.all() : await statement.run());
    }
    return results;
  },
};

const env = {
  DB,
  SITE_NAME: '简短分享',
  EMAIL: 'owner@example.com',
  IMG: '',
  ADMIN_ENABLED: 'true',
  ADMIN_USERNAME: 'admin',
  ADMIN_PASSWORD: 'test-password',
  PBKDF2_ITERATIONS: '10000',
  SESSION_TTL_HOURS: '168',
  SESSION_BIND_IP: 'true',
};

const ORIGIN = 'https://s.example.com';
// 203.0.113.0/24 是文档保留地址，避免测试里出现真实 IP
const IP = '203.0.113.10';

function makeCtx() {
  const pending = [];
  return {
    waitUntil(promise) {
      pending.push(Promise.resolve(promise).catch(() => {}));
    },
    async settle() {
      await Promise.all(pending);
    },
  };
}

async function call(path, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set('CF-Connecting-IP', options.ip || IP);
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (options.cookie) headers.set('Cookie', options.cookie);
  const request = new Request(ORIGIN + path, {
    method: options.method || 'GET',
    headers,
    body: options.body,
  });
  const ctx = makeCtx();
  const response = await worker.fetch(request, env, ctx);
  await ctx.settle();
  return response;
}

async function json(path, options) {
  const response = await call(path, options);
  const text = await response.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = null; }
  return { response, data, text };
}

function cookieFrom(response) {
  const raw = response.headers.get('Set-Cookie') || '';
  return raw.split(';')[0];
}

let count = 0;
function ok(value, message) {
  assert.ok(value, message);
  count++;
}

const api = (body) => json('/api', { method: 'POST', body: JSON.stringify(body) });

// 1. 首页与静态资源
let response = await call('/');
ok(response.status === 200, '首页应 200');
let html = await response.text();
ok(html.includes('owner@example.com') && html.includes("url('/bg.svg')"), '首页邮箱与背景应正确');
ok(html.includes('custom-select-trigger') && !html.includes('后缀已使用') && !html.includes('cdnjs'), '首页应使用自定义下拉、不渲染统计且无外部 CDN');
ok(html.includes('/og.jpg') && html.includes('twitter:card') && html.includes('/site.webmanifest'), '首页应带完整分享与 PWA 标签');
for (const [path, type] of [
  ['/bg.svg', 'image/svg'],
  ['/favicon.svg', 'image/svg'],
  ['/favicon.ico', 'image/x-icon'],
  ['/favicon-16x16.png', 'image/png'],
  ['/favicon-32x32.png', 'image/png'],
  ['/icon-192.png', 'image/png'],
  ['/icon-512.png', 'image/png'],
  ['/apple-touch-icon.png', 'image/png'],
  ['/mstile-150.png', 'image/png'],
  ['/mask-icon.svg', 'image/svg'],
  ['/og.jpg', 'image/jpeg'],
  ['/og.svg?t=x', 'image/svg'],
  ['/browserconfig.xml', 'application/xml'],
  ['/site.webmanifest', 'application/manifest+json'],
  ['/robots.txt', 'text/plain'],
  ['/healthz', 'text/plain'],
]) {
  response = await call(path);
  ok(response.status === 200 && (response.headers.get('content-type') || '').includes(type), path + ' 应正常');
}
response = await call('/favicon.ico');
let bin = new Uint8Array(await response.arrayBuffer());
ok(bin[0] === 0 && bin[2] === 1, 'favicon.ico 应为标准 ICO');
response = await call('/og.jpg');
bin = new Uint8Array(await response.arrayBuffer());
ok(bin[0] === 0xff && bin[1] === 0xd8, 'OG 图应为 JPEG');
response = await call('/site.webmanifest');
ok((await response.json()).icons.length === 3, 'PWA 清单应包含 3 个图标');
response = await call('/healthz');
ok(response.headers.get('access-control-allow-origin') === '*'
  && response.headers.get('access-control-allow-methods') === '*'
  && response.headers.get('access-control-allow-headers') === '*',
  '所有响应应允许任意来源、请求方法和请求头跨域');
response = await call('/', { method: 'OPTIONS' });
ok(response.status === 204
  && response.headers.get('access-control-allow-origin') === '*'
  && response.headers.get('access-control-allow-methods') === '*'
  && response.headers.get('access-control-allow-headers') === '*',
  'OPTIONS 预检应返回通配跨域头');
const realCurrentFetch = globalThis.fetch;
let currentIpText = '';
try {
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ code: 200, data: { country: '示例国', province: '示例省', city: '示例市', isp: '示例运营商', scene: '示例标签' } }),
  });
  response = await call('/?id=ip');
  currentIpText = await response.text();
} finally {
  globalThis.fetch = realCurrentFetch;
}
ok(response.status === 200 && currentIpText.includes(IP) && currentIpText.includes('示例国-示例省-示例市'), '?id=ip 应优先使用归属地接口');
response = await call('/?id=ua', {
  headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36 Edg/120.0' },
});
const uaSvg = await response.text();
ok(uaSvg.includes('Edge 120.0') && uaSvg.includes('Blink 120.0') && uaSvg.includes('CPU amd64'), '?id=ua 应返回引擎和 CPU 等完整信息');
ok(!uaSvg.includes('引擎'), '?id=ua 不应显示“引擎”文字');

// MAC/OUI 查询：只使用根路径 ?mac，支持分隔符、OUI 前缀和完整 MAC
const realMacFetch = globalThis.fetch;
let macText = '';
let macPrefixStatus = 0;
let macNotFound = '';
let macInvalid = '';
try {
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => [[['示例厂商', 'Extreme Networks Headquarters']]],
  });
  response = await call('/?mac=A8%3AC6%3A47');
  macPrefixStatus = response.status;
  macText = await response.text();
  response = await call('/?mac=A8C647');
  ok(response.status === 200 && (await response.text()) === '示例厂商', '?mac 应支持无分隔符的 OUI 前缀');
  response = await call('/?mac=A8-C6-47-00-11-22');
  ok(response.status === 200 && (await response.text()) === '示例厂商', '?mac 应支持带分隔符的完整 MAC 地址');
  response = await call('/?mac=A8%7CC6%7C47');
  ok(response.status === 200 && (await response.text()) === '示例厂商', '?mac 应支持竖线分隔符');
  response = await call('/?mac=FFFFFF');
  macNotFound = await response.text();
  response = await call('/?mac=ZZZZZZ');
  macInvalid = await response.text();
} finally {
  globalThis.fetch = realMacFetch;
}
ok(macPrefixStatus === 200 && macText === '示例厂商', '?mac 应支持 OUI 前缀并翻译厂商名');
ok(macNotFound === '未查询到厂商信息', '?mac 未匹配时应返回未查询到厂商信息');
ok(macInvalid.includes('MAC 地址格式不正确'), '?mac 非法内容应提示格式错误');

// 公开归属地查询：不需要登录，服务端依次尝试第三方接口
const realPublicFetch = globalThis.fetch;
let publicGeo = '';
let publicBadge = '';
try {
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ code: 200, data: { country: '示例国', province: '示例省', city: '示例市', isp: '示例运营商', scene: '示例标签' } }),
  });
  response = await call('/?ip=203.0.113.10');
  publicGeo = await response.text();
  const textStatus = response.status;
  response = await call('/?ip=203.0.113.10&id=svg');
  publicBadge = await response.text();
  ok(textStatus === 200 && publicGeo === '示例国-示例省-示例市 示例运营商 示例标签', '公开 IP 归属地查询应无需登录');
} finally {
  globalThis.fetch = realPublicFetch;
}
ok(response.status === 200 && publicBadge.startsWith('<svg') && publicBadge.includes('textLength='), '公开 SVG 查询应使用 badge-maker 布局');

// 2. 创建短链、密码保护、路径/参数拼接
let result = await api({ longUrl: 'https://example.com', shortCode: 'hello', password: 'pw12', expiration: '', burn_after_reading: 'false', type: 'link' });
ok(result.response.status === 200 && result.data.type === 'link' && result.data.URL_NAME === 'hello', '创建 link 成功');
ok(result.data.short_url === ORIGIN + '/hello', '返回短链应正确');

// 长内容必须按原始换行、空格、缩进和特殊符号保存，JSON 请求不会把它们变成一行
const specialContent = '第一行\n  缩进\t"引号" & <b>标签</b> 😀';
result = await api({ longUrl: specialContent, shortCode: 'special-api', type: 'text' });
const specialPage = await call('/special-api');
const specialPageText = await specialPage.text();
ok(result.response.status === 200 && specialPage.status === 200 && specialPageText === specialContent,
  '首页 API 应原样保存并输出特殊字符、换行、空格和缩进');

response = await call('/hello?a=1');
ok(response.status === 302 && response.headers.get('location') === 'https://example.com?a=1', 'link 应带查询串跳转');
ok(response.headers.get('referrer-policy') === 'no-referrer', '短链跳转不应把来源 URL 泄露给目标站');
response = await call('/missing');
ok(response.status === 302 && response.headers.get('location') === '/', '不存在后缀应回首页');
result = await api({ longUrl: '   ', shortCode: 'empty1', type: 'text' });
ok(result.response.status === 400 && String(result.data.error).includes('不能为空'), '空内容应被 API 拒绝');
result = await json('/api', { method: 'POST', body: 'null' });
ok(result.response.status === 400 && String(result.data.error).includes('JSON 对象'), '非对象 JSON 应返回 400 而不是 500');
result = await api({ longUrl: 'ok', shortCode: 'longpw', type: 'text', accessPassword: 'x'.repeat(201) });
ok(result.response.status === 400 && String(result.data.error).includes('访问密码不能超过'), '访问密码超过 200 位应被拒绝而不是静默截断');

response = await call('/qr.svg?text=' + encodeURIComponent('https://s.example.com/hello?x=中文'));
const qrBody = await response.text();
ok(
  response.status === 200
    && response.headers.get('content-type').includes('image/svg+xml')
    && qrBody.startsWith('<svg'),
  '二维码接口应生成可保存的 SVG',
);

result = await api({ longUrl: 'https://evil.test', shortCode: 'hello', password: 'bad', type: 'link' });
ok(result.response.status === 400 && result.data.error.includes('密码错误'), '错误密码不能覆盖');
result = await api({ longUrl: 'https://example.org/base', shortCode: 'hello', password: 'pw12', type: 'link' });
ok(result.response.status === 200, '正确密码可更新');
response = await call('/hello/x?q=1');
ok(response.headers.get('location') === 'https://example.org/base/x?q=1', '子路径应拼接');

// 目标地址已有查询串/锚点时，子路径和新增参数不能拼坏
result = await api({ longUrl: 'https://example.org/base?x=1#frag', shortCode: 'query1', type: 'link' });
ok(result.response.status === 200, '创建带查询串与锚点的短链成功');
response = await call('/query1/extra?y=2');
ok(response.headers.get('location') === 'https://example.org/base/extra?x=1&y=2#frag', '查询串、子路径与锚点应正确合并');

result = await api({ longUrl: 'x', shortCode: 'badtype', type: 'bad' });
ok(result.response.status === 400, '非法类型应拒绝');
result = await api({ longUrl: '   ', shortCode: 'empty', type: 'text' });
ok(result.response.status === 400, '空内容应拒绝');
result = await api({ longUrl: 'x', shortCode: 'huge', type: 'text', expiration: '999999999999999999999' });
ok(result.response.status === 400, '超大有效期应拒绝而不是 500');
result = await api({ longUrl: 'x', shortCode: 'a', type: 'text' });
ok(result.response.status === 200 && result.data.URL_NAME === 'a', '自定义后缀不再限制最短长度');
result = await api({ longUrl: 'x', shortCode: 'shortpw', type: 'text', password: '123' });
ok(result.response.status === 400, '新设后缀密码至少 4 位');
result = await api({ longUrl: 'x', shortCode: 'shortap', type: 'text', accessPassword: '123' });
ok(result.response.status === 400, '新设访问密码至少 4 位');

result = await api({ longUrl: 'x', shortCode: 'admin', type: 'text' });
ok(result.response.status === 400, '保留后缀应拒绝');
result = await api({ longUrl: 'x', shortCode: 'a/b', type: 'text' });
ok(result.response.status === 400, '含斜杠后缀应拒绝');
result = await api({ longUrl: 'x', shortCode: '', type: 'text', password: '' });
const randomCode = result.data.URL_NAME;
ok(result.response.status === 200 && randomCode.length >= 6, '空后缀应随机生成至少 6 位');

// 3. 五种类型
result = await api({ longUrl: 'hello <b>text</b>', shortCode: 'text1', type: 'text' });
ok(result.response.status === 200, '创建文本成功');
response = await call('/text1');
ok(response.headers.get('content-type').includes('text/plain') && (await response.text()) === 'hello <b>text</b>', '文本应原样输出');

result = await api({ longUrl: '<html><head><title>x</title></head><body>hi</body></html>', shortCode: 'html1', type: 'html' });
response = await call('/html1');
ok(response.headers.get('content-type').includes('text/html'), 'HTML 类型应为 text/html');
html = await response.text();
ok(html.includes('og:title') && html.includes('og:image') && html.includes('twitter:card') && html.includes('<body>hi</body>'),
  'HTML 应插入完整分享标签');
ok(String(response.headers.get('content-security-policy')).includes('sandbox')
  && !String(response.headers.get('content-security-policy')).includes('allow-same-origin'),
  '用户 HTML 应使用 sandbox 隔离，不能读取同源存储');

result = await api({ longUrl: '第一行\n<b>第二行</b> & 😀', shortCode: 'page1', type: 'page' });
response = await call('/page1');
html = await response.text();
ok(response.status === 200 && html.includes('第一行') && html.includes('&lt;b&gt;第二行&lt;/b&gt; &amp; 😀')
  && html.includes('id="content"') && html.includes('og:title'), 'page 类型应渲染模板并转义特殊字符');
ok(String(response.headers.get('content-security-policy')).includes('sandbox'), 'page 类型也应使用 sandbox 隔离');

result = await api({ longUrl: 'https://embed.test/', shortCode: 'iframe1', type: 'iframe' });
response = await call('/iframe1', { headers: { 'User-Agent': 'Mozilla/5.0' } });
html = await response.text();
ok(response.status === 200 && html.includes('<iframe src="https://embed.test/"'), 'iframe 应渲染嵌套页');
response = await call('/iframe1', { headers: { 'User-Agent': 'curl/8.0' } });
ok(response.status === 302 && response.headers.get('location') === 'https://embed.test/', 'curl 访问 iframe 应直接跳转');

// 3.1 访问密码：独立认证页、查询参数跳过、Cookie 与冷却
result = await api({ longUrl: 'https://secret.test/path', shortCode: 'guard', password: 'editpw', accessPassword: 'open-sesame', type: 'link' });
ok(result.response.status === 200, '创建带访问密码的短链成功');
response = await call('/guard');
html = await response.text();
ok(response.status === 401 && html.includes('<main class="card"') && !html.includes('role="dialog"')
  && html.includes('name="access_password"'), '未验证应返回访问密码认证页');
response = await call('/guard?password=wrong');
html = await response.text();
ok(response.status === 401 && html.includes('访问密码不正确'), '错误访问密码应提示');
response = await call('/guard?password=open-sesame');
ok(response.status === 302 && response.headers.get('location') === 'https://secret.test/path', '正确密码参数应跳过验证并跳转');
response = await call('/guard?password=open-sesame&x=1');
ok(response.headers.get('location') === 'https://secret.test/path?x=1', '访问密码参数不应转发，其他参数应保留');
response = await call('/guard?password=other&pwd=open-sesame&x=1');
ok(response.headers.get('location') === 'https://secret.test/path?password=other&x=1',
  '只应移除值等于访问密码的参数，值不同的同名参数应保留转发');
response = await call('/guard/abc/?password=open-sesame&id=789&user=tom', {
  headers: { Upgrade: 'websocket' },
});
ok(
  response.status === 302
    && response.headers.get('location') === 'wss://secret.test/path/abc/?id=789&user=tom',
  'WebSocket 请求应改为 wss 并保留子路径与其余查询参数',
);
response = await call('/guard', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ access_password: 'open-sesame' }).toString(),
});
const accessCookie = cookieFrom(response);
ok(response.status === 303 && accessCookie.startsWith('su_a_'), '表单验证成功应设置访问 Cookie 并重定向');
response = await call('/guard?x=1&password=other', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ access_password: 'open-sesame', access_verify: '1' }).toString(),
});
ok(response.status === 303 && response.headers.get('location') === '/guard?x=1&password=other',
  '表单验证成功的跳转地址应保留值不同的同名参数');
response = await call('/guard');
ok(!(response.headers.get('content-security-policy') || '').includes('form-action'),
  '访问密码页不应下发 form-action，避免浏览器拦截验证后的外链跳转');
response = await call('/guard', { cookie: accessCookie });
ok(response.status === 302 && response.headers.get('location') === 'https://secret.test/path', '访问 Cookie 应允许后续访问');
response = await call('/guard', {
  method: 'POST',
  cookie: accessCookie,
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ access_password: 'open-sesame', access_verify: '1' }).toString(),
});
ok(response.status === 303 && response.headers.get('location') === '/guard',
  '已验证后重复提交访问表单应 303 回同源短链，不能走 POST 代理转发到目标站');

// 带访问密码的 text/html/iframe：验证通过后仍应返回同源内容
for (const [shortCode, type, longUrl, expected] of [
  ['guard-text', 'text', 'only for guard text', 'only for guard text'],
  ['guard-html', 'html', '<p>guard html ok</p>', '<p>guard html ok</p>'],
  ['guard-iframe', 'iframe', 'https://embed.test/', 'https://embed.test'],
]) {
  await api({ longUrl, shortCode, type, accessPassword: 'pw1234' });
  const first = await call('/' + shortCode);
  ok(first.status === 401, shortCode + ' 未验证应返回访问密码页');
  const post = await call('/' + shortCode, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ access_password: 'pw1234', access_verify: '1' }).toString(),
  });
  const contentCookie = cookieFrom(post);
  ok(post.status === 303 && post.headers.get('location') === '/' + shortCode,
    shortCode + ' 表单验证应 303 回同源地址');
  const page = await call('/' + shortCode, {
    cookie: contentCookie,
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  const body = await page.text();
  ok(page.status === 200 && body.includes(expected), shortCode + ' 验证后应直接返回内容');
}

await api({ longUrl: 'https://x.test', shortCode: 'guard2', accessPassword: 'right', type: 'link' });
for (let i = 0; i < 5; i++) await call('/guard2?password=bad');
response = await call('/guard2?password=bad');
ok(response.status === 429, '访问密码连续错误应触发登录同款冷却');

// 4. 阅后即焚与过期
await api({ longUrl: 'secret', shortCode: 'burn1', type: 'text', burn_after_reading: 'true' });
response = await call('/burn1');
ok((await response.text()) === 'secret', '阅后即焚首次可访问');
response = await call('/burn1');
ok(response.status === 302 && response.headers.get('location') === '/', '阅后即焚第二次应删除并回首页');

await api({ longUrl: 'old', shortCode: 'old1', type: 'text', expiration: '-5' });
response = await call('/old1');
ok((await response.text()) === '链接已过期', '过期应提示并删除');
response = await call('/old1');
ok(response.status === 302, '过期删除后应回首页');

// 5. 后台登录与会话
response = await call('/admin');
ok(response.status === 303 && response.headers.get('location') === '/admin-auth', '未登录应跳登录');
response = await call('/admin-auth');
ok(response.status === 200 && (await response.text()).includes('管理员登录'), '登录页应正常');

let login = await call('/admin-auth', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: ORIGIN },
  body: new URLSearchParams({ username: 'admin', password: 'wrong' }).toString(),
});
ok(login.status === 401, '错误密码应 401');
login = await call('/admin-auth', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://evil.test' },
  body: new URLSearchParams({ username: 'admin', password: 'test-password' }).toString(),
});
ok(login.status === 403, '跨站登录应拒绝');
login = await call('/admin-auth', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
    Origin: 'https://proxy.example.com',
    'Sec-Fetch-Site': 'same-origin',
  },
  body: new URLSearchParams({ username: 'admin', password: 'test-password' }).toString(),
});
ok(login.status === 303 && login.headers.get('set-cookie')?.includes('HttpOnly'), '代理改写 Host 时登录应放行并下发 HttpOnly 会话');
ok(login.headers.get('set-cookie')?.includes('SameSite=Strict'), 'Cookie 应为 SameSite=Strict');
const cookie = cookieFrom(login);

response = await call('/admin', { cookie });
ok(response.status === 200 && (await response.text()).includes('管理控制台'), '登录后应进入新后台');

const withAuth = { cookie, headers: { 'X-Requested-With': 'fetch' } };
let stats = await json('/admin/api/stats', withAuth);
ok(stats.response.status === 200 && stats.data.totalRules >= 6 && stats.data.totalVisits >= 3, '统计应包含规则与访问');
const visitsBeforeFailure = stats.data.totalVisits;
await call('/missing');
await json('/api', { method: 'POST', body: JSON.stringify({}) });
const statsAfterFailure = await json('/admin/api/stats', withAuth);
ok(statsAfterFailure.data.totalVisits === visitsBeforeFailure, '不存在后缀和 API 请求不应计入转址统计');

let rules = await json('/admin/api/rules?page=1&pageSize=100', withAuth);
if (rules.response.status !== 200 || !Array.isArray(rules.data?.rows)) {
  console.error('列表接口返回：', rules.response.status, rules.text);
}
ok(rules.response.status === 200 && rules.data.total >= 6 && Array.isArray(rules.data.rows), '后台列表应分页返回');
const guardRow = rules.data.rows.find((row) => row.shortCode === 'guard');
ok(guardRow && guardRow.accessPassword === 'open-sesame', '后台列表应返回访问密码供展示与编辑');
ok(guardRow && guardRow.clientIP === IP, '后台列表应返回具体客户端 IP');
const passwordSearch = await json('/admin/api/rules?q=editpw&page=1&pageSize=10', withAuth);
const accessPasswordSearch = await json('/admin/api/rules?q=open-sesame&page=1&pageSize=10', withAuth);
ok(
  passwordSearch.response.status === 200 && accessPasswordSearch.response.status === 200
    && passwordSearch.data.rows.some((row) => row.shortCode === 'guard')
    && accessPasswordSearch.data.rows.some((row) => row.shortCode === 'guard'),
  '后台应支持按后缀密码和访问密码搜索',
);

// 备份与恢复：导出完整格式、导入新记录、检测冲突并处理冲突
const backupExport = await json('/admin/api/backup', withAuth);
ok(
  backupExport.response.status === 200 && backupExport.data.format === 'short-url-backup'
    && Array.isArray(backupExport.data.rules)
    && backupExport.data.rules.some((row) => row.shortCode === 'guard')
    && backupExport.data.stats && typeof backupExport.data.stats === 'object'
    && backupExport.data.settings && typeof backupExport.data.settings === 'object'
    && Object.prototype.hasOwnProperty.call(backupExport.data.settings, 'site_name'),
  '备份接口应导出完整规则、统计和站点设置',
);
const restoreRule = {
  shortCode: 'restore-demo',
  longUrl: 'https://restore.test/v1',
  password: 'restore-pw',
  accessPassword: 'restore-access',
  expiration: '',
  burnAfterReading: 'false',
  type: 'link',
  clientIP: '203.0.113.99',
  lastUpdate: '2026-12-13 20:00:00',
  createdAt: '2026-12-13 20:00:00',
};
result = await json('/admin/api/restore', {
  method: 'POST',
  ...withAuth,
  body: JSON.stringify({ format: 'short-url-backup', version: 1, rules: [restoreRule] }),
});
ok(result.response.status === 200 && result.data.imported === 1 && result.data.conflicts.length === 0, '恢复应导入不冲突记录');
const conflictRule = Object.assign({}, restoreRule, { longUrl: 'https://restore.test/v2' });
result = await json('/admin/api/restore', {
  method: 'POST',
  ...withAuth,
  body: JSON.stringify({ format: 'short-url-backup', version: 1, rules: [conflictRule] }),
});
ok(result.response.status === 200 && result.data.imported === 0 && result.data.conflicts.length === 1
  && result.data.conflicts[0].incoming.longUrl === 'https://restore.test/v2', '恢复应返回重名后缀的双方数据');
result = await json('/admin/api/restore/conflict', {
  method: 'POST',
  ...withAuth,
  body: JSON.stringify({ rule: conflictRule, action: 'backup' }),
});
const restoredList = await json('/admin/api/rules?q=restore-demo&page=1&pageSize=10', withAuth);
ok(result.response.status === 200 && result.data.imported === 1
  && restoredList.data.rows[0]?.longUrl === 'https://restore.test/v2', '冲突处理应可导入备份版本');
result = await json('/admin/api/restore', {
  method: 'POST',
  ...withAuth,
  body: JSON.stringify({ format: 'short-url-backup', version: 1, rules: [] }),
});
ok(result.response.status === 400, '空备份应拒绝导入');

// 特殊字符往返：JSON 只做标准转义，备份内容导入数据库后必须逐字段保持一致
const specialRule = {
  shortCode: 'special-roundtrip',
  longUrl: '特殊内容 "双引号" \'单引号\' \\反斜杠\n第二行\t制表符 & <script>alert("x")</script> 😀🚀 100%',
  password: 'p"\'\\<>&😀',
  accessPassword: 'a"\'\\<>&🚀',
  expiration: '',
  burnAfterReading: 'true',
  type: 'text',
  clientIP: '203.0.113.77',
  lastUpdate: '2026-12-13 20:01:02',
  createdAt: '2026-12-13 20:00:59',
  version: 7,
};
const specialFields = ['shortCode', 'longUrl', 'password', 'accessPassword', 'clientIP', 'expiration', 'burnAfterReading', 'type', 'lastUpdate', 'createdAt', 'version'];
function matchesSpecialRule(row) {
  return Boolean(row) && specialFields.every((field) => row[field] === specialRule[field]);
}
result = await json('/admin/api/restore', {
  method: 'POST',
  ...withAuth,
  body: JSON.stringify({ format: 'short-url-backup', version: 1, rules: [specialRule] }),
});
const specialImported = await json('/admin/api/rules?q=special-roundtrip&page=1&pageSize=10', withAuth);
ok(result.response.status === 200 && matchesSpecialRule(specialImported.data.rows[0]), '恢复应原样保留引号、反斜杠、换行、HTML 和 emoji');

const specialBackup = await json('/admin/api/backup', withAuth);
const specialExported = specialBackup.data.rules.find((row) => row.shortCode === 'special-roundtrip');
ok(specialBackup.response.status === 200 && matchesSpecialRule(specialExported), '备份导出应原样保留特殊字符');

await call('/admin/api/rules?code=special-roundtrip', { method: 'DELETE', ...withAuth });
result = await json('/admin/api/restore', {
  method: 'POST',
  ...withAuth,
  body: JSON.stringify({ format: 'short-url-backup', version: 1, rules: [specialExported] }),
});
const specialReimported = await json('/admin/api/rules?q=special-roundtrip&page=1&pageSize=10', withAuth);
ok(result.response.status === 200 && matchesSpecialRule(specialReimported.data.rows[0]), '备份文件再次导入后应与导出字段完全一致');

// 统计恢复取最大值，不能被较小的备份统计覆盖
const statsBeforeRestore = (await json('/admin/api/backup', withAuth)).data.stats;
result = await json('/admin/api/restore', {
  method: 'POST',
  ...withAuth,
  body: JSON.stringify({
    format: 'short-url-backup',
    version: 1,
    rules: [{ ...specialRule, shortCode: 'stats-max' }],
    stats: { totalVisits: 0, todayVisits: 0, lastVisitsDate: '', todayNewRules: 0, lastRulesDate: '' },
  }),
});
const statsAfterRestore = (await json('/admin/api/backup', withAuth)).data.stats;
ok(result.response.status === 200
  && statsAfterRestore.totalVisits === statsBeforeRestore.totalVisits
  && statsAfterRestore.todayVisits >= statsBeforeRestore.todayVisits,
  '恢复统计时应保留较大的统计值');

// 站点设置差异必须由用户选择；选择现有设置时不能发生改动
const currentSettings = (await json('/admin/api/settings', withAuth)).data;
const settingsRule = { ...specialRule, shortCode: 'settings-diff' };
result = await json('/admin/api/restore', {
  method: 'POST',
  ...withAuth,
  body: JSON.stringify({
    format: 'short-url-backup',
    version: 1,
    rules: [settingsRule],
    settings: { site_name: '备份站点', email: 'backup@example.com', img: '/backup.svg' },
  }),
});
ok(result.response.status === 200 && result.data.settingsConflict
  && result.data.settingsConflict.incoming.site_name === '备份站点'
  && result.data.settingsConflict.existing.site_name === currentSettings.siteName,
  '站点设置不同时应返回设置差异而不是直接覆盖');
result = await json('/admin/api/restore/settings', {
  method: 'POST',
  ...withAuth,
  body: JSON.stringify({ action: 'existing', settings: result.data.settingsConflict.incoming }),
});
const settingsKept = (await json('/admin/api/settings', withAuth)).data;
ok(result.response.status === 200 && settingsKept.siteName === currentSettings.siteName,
  '站点设置差异选择保留现有设置时不应修改');
result = await json('/admin/api/restore/settings', {
  method: 'POST',
  ...withAuth,
  body: JSON.stringify({ action: 'backup', settings: { site_name: '备份站点', email: 'backup@example.com', img: '/backup.svg' } }),
});
const settingsImported = (await json('/admin/api/settings', withAuth)).data;
ok(result.response.status === 200 && settingsImported.siteName === '备份站点'
  && settingsImported.email === 'backup@example.com' && settingsImported.img === '/backup.svg',
  '站点设置差异选择导入备份时应应用备份设置');
await json('/admin/api/settings', {
  method: 'PUT',
  ...withAuth,
  body: JSON.stringify({ siteName: currentSettings.siteName, email: currentSettings.email, img: currentSettings.img }),
});

// 客户端 IP 生命周期：创建时记录 API 请求 IP，控制台编辑不改，公开 API 更新刷新
result = await json('/api', {
  method: 'POST',
  ip: '203.0.113.50',
  body: JSON.stringify({ longUrl: 'https://example.com/ip', shortCode: 'iptest', password: 'pw12', type: 'link' }),
});
const ipCreated = await json('/admin/api/rules?q=iptest&page=1&pageSize=10', withAuth);
ok(result.response.status === 200 && ipCreated.data.rows[0]?.clientIP === '203.0.113.50', '创建时应记录 API 请求客户端 IP');
response = await call('/admin/api/rules', {
  method: 'PUT',
  ...withAuth,
  body: JSON.stringify({ shortCode: 'iptest', longUrl: 'https://example.com/ip-admin', type: 'link' }),
});
const ipAfterAdminEdit = await json('/admin/api/rules?q=iptest&page=1&pageSize=10', withAuth);
ok(response.status === 200 && ipAfterAdminEdit.data.rows[0]?.clientIP === '203.0.113.50', '控制台编辑不应改写客户端 IP');
result = await json('/api', {
  method: 'POST',
  ip: '2001:db8::50',
  body: JSON.stringify({ longUrl: 'https://example.com/ip-api', shortCode: 'iptest', password: 'pw12', type: 'link' }),
});
const ipAfterApiUpdate = await json('/admin/api/rules?q=iptest&page=1&pageSize=10', withAuth);
ok(result.response.status === 200 && ipAfterApiUpdate.data.rows[0]?.clientIP === '2001:db8::50', '公开 API 更新应刷新并记录 IPv6 客户端 IP');

const injectionCode = "x'); DROP TABLE rules;--";
result = await json('/api', {
  method: 'POST',
  body: JSON.stringify({ longUrl: 'https://example.com/sql', shortCode: injectionCode, type: 'link' }),
});
const injectionList = await json(
  '/admin/api/rules?q=' + encodeURIComponent(injectionCode) + '&page=1&pageSize=10',
  withAuth,
);
ok(
  result.response.status === 200 && injectionList.response.status === 200
    && injectionList.data.rows.some((row) => row.shortCode === injectionCode),
  'SQL 关键字后缀应作为普通字符串保存，不破坏数据库',
);

// 后台按后缀查询归属地：模拟第三方接口，确认服务端复用回退逻辑且不返回 IP
const realFetch = globalThis.fetch;
let geoProviderCalls = 0;
try {
  globalThis.fetch = async () => {
    geoProviderCalls++;
    return {
      ok: true,
      json: async () => ({ code: 200, data: { country: '示例国', province: '示例省', city: '示例市', isp: '示例运营商', scene: '示例标签' } }),
    };
  };
  result = await json('/admin/api/ip-geo', {
    method: 'POST',
    ...withAuth,
    body: JSON.stringify({ shortCode: 'hello' }),
  });
  const codeGeoResult = result;
  const codeGeoProviderCalls = geoProviderCalls;
  result = await json('/admin/api/ip-geo', {
    method: 'POST',
    ...withAuth,
    body: JSON.stringify({ ip: IP }),
  });
  const ipGeoResult = result;
  result = codeGeoResult;
  ok(
    codeGeoProviderCalls === 1 && codeGeoResult.response.status === 200
      && codeGeoResult.data.geo === '示例国-示例省-示例市 示例运营商 示例标签'
      && !JSON.stringify(codeGeoResult.data).includes(IP),
    '后台归属地查询应复用接口且不返回原始 IP',
  );
  ok(
    ipGeoResult.response.status === 200 && geoProviderCalls === 2
      && ipGeoResult.data.geo === '示例国-示例省-示例市 示例运营商 示例标签',
    '操作日志按 IP 查询应复用同一归属地弹窗接口',
  );
} finally {
  globalThis.fetch = realFetch;
}

// 首页用正确的后缀密码可以修改访问密码
result = await api({ shortCode: 'guard', password: 'editpw', type: 'link', longUrl: 'https://secret.test/home-edit', accessPassword: 'home-edit-pass' });
ok(result.response.status === 200, '首页验证后缀密码后可修改访问密码');
response = await call('/guard?password=home-edit-pass');
ok(response.status === 302 && response.headers.get('location') === 'https://secret.test/home-edit', '修改后的访问密码应立即生效');

// 会话 IP 绑定
response = await call('/admin/api/stats', { cookie, headers: { 'X-Requested-With': 'fetch' }, ip: '203.0.113.11' });
ok(response.status === 401, 'IP 变化应使会话失效');

// 6. 后台编辑、CSRF
response = await call('/admin/api/rules', {
  method: 'PUT',
  cookie,
  body: JSON.stringify({ shortCode: 'text1', longUrl: 'updated', type: 'text' }),
});
ok(response.status === 403, '缺少自定义头应拒绝');
response = await call('/admin/api/rules', {
  method: 'PUT',
  cookie,
  headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch', Origin: 'https://evil.test' },
  body: JSON.stringify({ shortCode: 'text1', longUrl: 'updated', type: 'text' }),
});
ok(response.status === 403, '跨站 Origin 应拒绝');
response = await call('/admin/api/rules', {
  method: 'PUT',
  cookie,
  headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch', Origin: ORIGIN },
  body: JSON.stringify({ shortCode: 'text1', longUrl: 'updated text', type: 'text', expiration: '2026-12-31 23:59:59' }),
});
ok(response.status === 200, '同源编辑应成功');
ok((await (await call('/text1')).text()) === 'updated text', '编辑应立即生效');

// 后台编辑也必须遵守后缀密码最小长度
result = await json('/admin/api/rules', {
  method: 'PUT',
  ...withAuth,
  body: JSON.stringify({ shortCode: 'guard', longUrl: 'https://secret.test/too-short', password: '123', type: 'link' }),
});
ok(result.response.status === 400, '后台修改后缀密码也要求至少 4 位');
result = await json('/admin/api/rules', {
  method: 'PUT',
  ...withAuth,
  body: JSON.stringify({ shortCode: 'guard', longUrl: 'https://secret.test/too-short', type: 'link', accessPassword: '123' }),
});
ok(result.response.status === 400, '后台修改访问密码也要求至少 4 位');

// 后台可编辑访问密码
result = await json('/admin/api/rules', {
  method: 'PUT',
  ...withAuth,
  body: JSON.stringify({ shortCode: 'guard', longUrl: 'https://secret.test/admin-edit', password: 'editpw', accessPassword: 'admin-edit-pass', type: 'link' }),
});
ok(result.response.status === 200, '后台编辑访问密码应成功');
response = await call('/guard?password=admin-edit-pass');
ok(response.status === 302 && response.headers.get('location') === 'https://secret.test/admin-edit', '后台修改后的访问密码应立即生效');

// 未传密码字段的编辑请求不应误清空后缀密码和访问密码
result = await json('/admin/api/rules', {
  method: 'PUT',
  ...withAuth,
  body: JSON.stringify({ shortCode: 'guard', longUrl: 'https://secret.test/admin-edit-2', type: 'link' }),
});
ok(result.response.status === 200, '部分字段更新应成功');
response = await call('/guard?password=admin-edit-pass');
ok(response.status === 302 && response.headers.get('location') === 'https://secret.test/admin-edit-2', '未传访问密码时应保留原值');
result = await api({ shortCode: 'guard', password: 'editpw', longUrl: 'https://secret.test/admin-edit-3', type: 'link' });
ok(result.response.status === 200, '公开接口未传访问密码时也应保留原值');
response = await call('/guard?password=admin-edit-pass');
ok(response.status === 302 && response.headers.get('location') === 'https://secret.test/admin-edit-3', '公开接口更新后访问密码仍然有效');

// 7. 删除、批量、清理过期
result = await json('/admin/api/rules?code=' + encodeURIComponent(randomCode), { method: 'DELETE', ...withAuth });
ok(result.response.status === 200 && result.data.deleted === 1, '单条删除应成功');
result = await json('/admin/api/rules/batch-delete', { method: 'POST', ...withAuth, body: JSON.stringify({ codes: ['html1', 'page1'] }) });
ok(result.response.status === 200 && result.data.deleted === 2, '批量删除应成功');
await api({ longUrl: 'e1', shortCode: 'exp1', type: 'text', expiration: '-1' });
await api({ longUrl: 'e2', shortCode: 'exp2', type: 'text', expiration: '-1' });
result = await json('/admin/api/rules/delete-expired', { method: 'POST', ...withAuth });
ok(result.response.status === 200 && result.data.deleted === 2, '清理过期应删除 2 条');

// 8. 站点设置
result = await json('/admin/api/settings', withAuth);
ok(result.response.status === 200 && result.data.email === 'owner@example.com', '设置读取应成功');
result = await json('/admin/api/settings', {
  method: 'PUT',
  ...withAuth,
  body: JSON.stringify({ siteName: '我的短链', email: 'new@example.com', img: 'https://img.example.com/bg.jpg' }),
});
ok(result.response.status === 200, '设置保存应成功');
response = await call('/');
html = await response.text();
ok(html.includes('new@example.com') && html.includes('https://img.example.com/bg.jpg') && html.includes('我的短链'), '首页应使用新设置');
response = await call('/site.webmanifest');
ok((await response.json()).name === '我的短链', 'PWA 清单应跟随后台站点名称');

// 联系邮箱留空时首页不展示联系信息
result = await json('/admin/api/settings', {
  method: 'PUT',
  ...withAuth,
  body: JSON.stringify({ siteName: '我的短链', email: '', img: '' }),
});
ok(result.response.status === 200, '清空联系邮箱应保存成功');
response = await call('/');
html = await response.text();
ok(!html.includes('mailto:') && !html.includes('class="contact"'), '联系邮箱为空时首页不应展示联系信息');

// 联系方式不限制邮箱格式，中文、特殊符号和 emoji 只按长度保存
result = await json('/admin/api/settings', {
  method: 'PUT',
  ...withAuth,
  body: JSON.stringify({ siteName: '我的短链', email: '联系方式：示例-123 🎉 <测试>', img: '' }),
});
ok(result.response.status === 200 && result.data.email === '联系方式：示例-123 🎉 <测试>', '联系方式应支持任意文本');
response = await call('/');
html = await response.text();
ok(html.includes('contact-value">联系方式：示例-123 🎉 &lt;测试&gt;') && !html.includes('mailto:'), '任意联系方式应转义展示且不生成邮箱链接');

// 页脚徽章开关：默认开启，分别控制 /?id=svg 与 /?id=ua
const toggleBase = (await json('/admin/api/settings', withAuth)).data;
ok(toggleBase.showIpGeo === true && toggleBase.showBrowser === true, '页脚 IP 和浏览器徽章应默认开启');
const saveToggles = (showIpGeo, showBrowser) => json('/admin/api/settings', {
  method: 'PUT',
  ...withAuth,
  body: JSON.stringify({
    siteName: toggleBase.siteName,
    email: toggleBase.email,
    img: toggleBase.img,
    showIpGeo,
    showBrowser,
  }),
});
result = await saveToggles(false, true);
response = await call('/');
html = await response.text();
ok(result.response.status === 200 && !html.includes('src="/?id=svg"') && html.includes('src="/?id=ua"'),
  '关闭 IP 徽章后首页只保留浏览器徽章');
result = await saveToggles(false, false);
response = await call('/');
html = await response.text();
ok(result.response.status === 200 && !html.includes('class="footer-badges"')
  && !html.includes('src="/?id=svg"') && !html.includes('src="/?id=ua"'),
  '两个开关都关闭后首页不输出页脚徽章');
await saveToggles(true, true);
const toggleRestored = (await json('/admin/api/settings', withAuth)).data;
ok(toggleRestored.showIpGeo === true && toggleRestored.showBrowser === true, '页脚徽章开关应能重新开启');

// 9. 操作日志
result = await json('/admin/api/logs', withAuth);
ok(result.response.status === 200 && result.data.logs.some((item) => item.action === 'login-ok') && result.data.logs.some((item) => item.action === 'edit'), '日志应包含登录和编辑');
ok(result.data.logs.some((item) => item.ip === IP), '日志应保留客户端 IP 供排查');

// 10. 密码修改与会话撤销
result = await json('/admin/api/password', { method: 'POST', ...withAuth, body: JSON.stringify({ currentPassword: 'bad', newPassword: 'new-password-1' }) });
ok(result.response.status === 400, '当前密码错误应拒绝');
result = await json('/admin/api/password', { method: 'POST', ...withAuth, body: JSON.stringify({ currentPassword: 'test-password', newPassword: 'new-password-1' }) });
ok(result.response.status === 200, '修改密码应成功');
login = await call('/admin-auth', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ username: 'admin', password: 'test-password' }).toString(),
});
ok(login.status === 401, '旧密码应失效');
login = await call('/admin-auth', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ username: 'admin', password: 'new-password-1' }).toString(),
});
ok(login.status === 303, '新密码应可登录');
const cookie2 = cookieFrom(login);
response = await call('/admin/api/stats', { cookie, headers: { 'X-Requested-With': 'fetch' } });
ok(response.status === 200, '改密后当前会话应保留');
result = await json('/admin/api/logout-all', { method: 'POST', cookie: cookie2, headers: { 'X-Requested-With': 'fetch' } });
if (result.response.status !== 200 || !result.response.headers.get('set-cookie')?.includes('Max-Age=0')) {
  console.error('退出所有设备返回：', result.response.status, result.response.headers.get('set-cookie'), result.text);
}
ok(result.response.status === 200 && result.response.headers.get('set-cookie')?.includes('Max-Age=0'), '退出所有设备应清 Cookie');
response = await call('/admin/api/stats', { cookie, headers: { 'X-Requested-With': 'fetch' } });
ok(response.status === 401, '退出所有设备后旧会话应失效');

// 11. 登出
login = await call('/admin-auth', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ username: 'admin', password: 'new-password-1' }).toString(),
});
const cookie3 = cookieFrom(login);
response = await call('/admin-logout', { cookie: cookie3 });
ok(response.status === 303 && response.headers.get('set-cookie')?.includes('Max-Age=0'), '登出应清 Cookie');
response = await call('/admin/api/stats', { cookie: cookie3, headers: { 'X-Requested-With': 'fetch' } });
ok(response.status === 401, '登出后会话应失效');

// 12. 数据库落盘检查：密码与令牌都不能是明文
const userRow = await DB.prepare('SELECT password_hash, salt, iterations FROM admin_users WHERE username = ?').bind('admin').first();
ok(userRow && userRow.password_hash !== 'new-password-1' && userRow.salt.length > 10 && userRow.iterations >= 10000, '密码应加盐哈希存储');
const sessionRow = await DB.prepare('SELECT token_hash FROM admin_sessions LIMIT 1').first();
ok(!sessionRow || !cookie3.includes(sessionRow.token_hash), '会话令牌不应明文存储');

rmSync(DB_FILE, { force: true });
console.log('集成测试通过：' + count + ' 项断言');
