// D1 数据访问层：规则、统计、设置、登录限流、操作日志
import { bjDate, bjDateTime, truncate } from './utils.js';

const SETTINGS_KEYS = new Set(['email', 'img', 'site_name', 'show_ip_geo', 'show_browser']);

// 首次初始化及旧库升级需要执行的 DDL；已有完整结构时不再重复执行写操作
const SCHEMA_OBJECTS = [
  'rules',
  'stats',
  'settings',
  'login_attempts',
  'admin_users',
  'admin_sessions',
  'audit_logs',
  'idx_rules_last_update',
  'idx_rules_expiration',
  'idx_sessions_username',
  'idx_sessions_expires',
  'idx_audit_logs_created',
];

// isolate 内只初始化一次；部署后第一个请求会自动建表，用户忘记执行 schema.sql 也能跑起来
let schemaPromise = null;

export function ensureSchema(env) {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      // 每个新 isolate 的首个请求都会走到这里。先只读检查结构，避免长时间无访问后
      // 冷启动时每个请求都跑一遍 DDL 写事务；D1 写操作偶发失败时不再让页面 500。
      const { results: existing } = await env.DB
        .prepare("SELECT name FROM sqlite_master WHERE type IN ('table', 'index')")
        .all();
      const existingNames = new Set((existing || []).map((row) => row.name));
      const hasAllObjects = SCHEMA_OBJECTS.every((name) => existingNames.has(name));
      const { results: existingRuleColumns } = await env.DB.prepare('PRAGMA table_info(rules)').all();
      const columnNames = new Set((existingRuleColumns || []).map((column) => column.name));
      if (hasAllObjects && columnNames.has('access_password') && columnNames.has('version')) return;

      const tables = [
        `CREATE TABLE IF NOT EXISTS rules (
          code TEXT PRIMARY KEY,
          long_url TEXT NOT NULL DEFAULT '',
          password TEXT NOT NULL DEFAULT '',
          access_password TEXT NOT NULL DEFAULT '',
          client_ip TEXT NOT NULL DEFAULT '',
          expiration TEXT NOT NULL DEFAULT '',
          burn_after_reading TEXT NOT NULL DEFAULT 'false',
          type TEXT NOT NULL DEFAULT 'link',
          last_update TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT '',
          version INTEGER NOT NULL DEFAULT 0
        )`,
        `CREATE TABLE IF NOT EXISTS stats (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          total_visits INTEGER NOT NULL DEFAULT 0,
          today_visits INTEGER NOT NULL DEFAULT 0,
          last_visits_date TEXT NOT NULL DEFAULT '',
          today_new_rules INTEGER NOT NULL DEFAULT 0,
          last_rules_date TEXT NOT NULL DEFAULT ''
        )`,
        `CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL DEFAULT ''
        )`,
        `CREATE TABLE IF NOT EXISTS login_attempts (
          key TEXT PRIMARY KEY,
          attempts INTEGER NOT NULL DEFAULT 0,
          locked_until INTEGER NOT NULL DEFAULT 0
        )`,
        `CREATE TABLE IF NOT EXISTS admin_users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          salt TEXT NOT NULL,
          iterations INTEGER NOT NULL,
          created_at TEXT NOT NULL DEFAULT '',
          updated_at TEXT NOT NULL DEFAULT ''
        )`,
        `CREATE TABLE IF NOT EXISTS admin_sessions (
          token_hash TEXT PRIMARY KEY,
          username TEXT NOT NULL,
          ip TEXT NOT NULL DEFAULT '',
          created_at INTEGER NOT NULL,
          expires_at INTEGER NOT NULL,
          last_seen_at INTEGER NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS audit_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          action TEXT NOT NULL,
          detail TEXT NOT NULL DEFAULT '',
          ip TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT ''
        )`,
        'CREATE INDEX IF NOT EXISTS idx_rules_last_update ON rules(last_update)',
        'CREATE INDEX IF NOT EXISTS idx_rules_expiration ON rules(expiration)',
        'CREATE INDEX IF NOT EXISTS idx_sessions_username ON admin_sessions(username)',
        'CREATE INDEX IF NOT EXISTS idx_sessions_expires ON admin_sessions(expires_at)',
        'CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at)',
      ];
      await env.DB.batch(tables.map((sql) => env.DB.prepare(sql)));
      // 旧库升级：CREATE TABLE IF NOT EXISTS 不会补列，先查列再 ALTER，避免 D1 报重复列错误
      const { results: ruleColumns } = await env.DB.prepare('PRAGMA table_info(rules)').all();
      if (!(ruleColumns || []).some((column) => column.name === 'access_password')) {
        try {
          await env.DB.prepare("ALTER TABLE rules ADD COLUMN access_password TEXT NOT NULL DEFAULT ''").run();
        } catch (error) {
          // 多 isolate 同时升级时可能已被另一个 isolate 补列，复查后再决定是否抛出
          const { results: after } = await env.DB.prepare('PRAGMA table_info(rules)').all();
          if (!(after || []).some((column) => column.name === 'access_password')) throw error;
        }
      }
      if (!(ruleColumns || []).some((column) => column.name === 'version')) {
        try {
          await env.DB.prepare('ALTER TABLE rules ADD COLUMN version INTEGER NOT NULL DEFAULT 0').run();
        } catch (error) {
          const { results: after } = await env.DB.prepare('PRAGMA table_info(rules)').all();
          if (!(after || []).some((column) => column.name === 'version')) throw error;
        }
      }
    })().catch((error) => {
      // 失败后允许后续请求重试，避免一次瞬时错误导致整个 isolate 永久不可用
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

export function rowToRule(row) {
  if (!row) return null;
  return {
    shortCode: row.code,
    longUrl: row.long_url,
    password: row.password,
    accessPassword: row.access_password || '',
    clientIP: row.client_ip,
    expiration: row.expiration,
    burnAfterReading: row.burn_after_reading,
    type: row.type,
    lastUpdate: row.last_update,
    createdAt: row.created_at,
    version: Number(row.version) || 0,
  };
}

export async function getRule(env, code) {
  const row = await env.DB.prepare('SELECT * FROM rules WHERE code = ?').bind(code).first();
  return rowToRule(row);
}

/**
 * 保存规则：已存在时覆盖内容，但保留最初创建时间。
 * 用 version 做乐观并发控制，避免“读取后再写入”绕过密码或覆盖别人刚写的数据：
 * - expectedPassword 必须等于数据库当前密码
 * - expectedVersion 必须等于读取到的版本；新建时传 -1，任何并发插入都会失败
 * 返回值的 meta.changes 为 0 表示条件未命中，调用方应提示重试。
 */
export async function saveRule(env, rule) {
  return env.DB.prepare(
    `INSERT INTO rules (code, long_url, password, access_password, client_ip, expiration, burn_after_reading, type, last_update, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(code) DO UPDATE SET
       long_url = excluded.long_url,
       password = excluded.password,
       access_password = excluded.access_password,
       client_ip = excluded.client_ip,
       expiration = excluded.expiration,
       burn_after_reading = excluded.burn_after_reading,
       type = excluded.type,
       last_update = excluded.last_update,
       version = rules.version + 1
     WHERE rules.password = ? AND rules.version = ?`,
  ).bind(
    rule.shortCode,
    rule.longUrl || '',
    rule.password || '',
    rule.accessPassword || '',
    rule.clientIP || '',
    rule.expiration || '',
    rule.burnAfterReading || 'false',
    rule.type || 'link',
    rule.lastUpdate || bjDateTime(),
    rule.createdAt || bjDateTime(),
    rule.expectedPassword ?? rule.password ?? '',
    Number(rule.expectedVersion) || 0,
  ).run();
}

export async function updateRule(env, rule) {
  return env.DB.prepare(
    `UPDATE rules SET
       long_url = ?, password = ?, access_password = ?, expiration = ?, burn_after_reading = ?, type = ?, last_update = ?,
       version = version + 1
     WHERE code = ? AND version = ?`,
  ).bind(
    rule.longUrl || '',
    rule.password || '',
    rule.accessPassword || '',
    rule.expiration || '',
    rule.burnAfterReading || 'false',
    rule.type || 'link',
    bjDateTime(),
    rule.shortCode,
    Number(rule.expectedVersion) || 0,
  ).run();
}

export async function deleteRuleIfVersion(env, code, version) {
  return env.DB
    .prepare('DELETE FROM rules WHERE code = ? AND version = ?')
    .bind(code, Number(version) || 0)
    .run();
}

export async function deleteRule(env, code) {
  return env.DB.prepare('DELETE FROM rules WHERE code = ?').bind(code).run();
}

function escapeLike(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

/** 后台列表：服务端搜索、筛选、排序、分页，避免把整库数据一次性拉到前端 */
export async function listRules(env, options = {}) {
  const q = String(options.q || '').trim().slice(0, 200);
  const type = String(options.type || '').trim();
  const sortMap = {
    last_update: 'last_update',
    expiration: 'expiration',
    created_at: 'created_at',
    code: 'code',
  };
  const sort = sortMap[options.sort] || 'last_update';
  const order = String(options.order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';
  const page = Math.max(1, Number.parseInt(options.page, 10) || 1);
  const pageSize = Math.min(1000, Math.max(5, Number.parseInt(options.pageSize, 10) || 10));
  const offset = (page - 1) * pageSize;

  const where = [];
  const args = [];
  if (q) {
    const like = `%${escapeLike(q)}%`;
    where.push("(code LIKE ? ESCAPE '\\' OR long_url LIKE ? ESCAPE '\\' OR client_ip LIKE ? ESCAPE '\\'"
      + " OR password LIKE ? ESCAPE '\\' OR access_password LIKE ? ESCAPE '\\')");
    args.push(like, like, like, like, like);
  }
  if (type) {
    where.push('type = ?');
    args.push(type);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countStmt = env.DB.prepare(`SELECT COUNT(*) AS n FROM rules ${whereSql}`).bind(...args);
  const rowsStmt = env.DB
    .prepare(`SELECT * FROM rules ${whereSql} ORDER BY ${sort} ${order}, code ASC LIMIT ? OFFSET ?`)
    .bind(...args, pageSize, offset);

  const [countResult, rowsResult] = await env.DB.batch([countStmt, rowsStmt]);
  const total = countResult.results?.[0]?.n || 0;
  const rows = (rowsResult.results || []).map(rowToRule);
  return { total, page, pageSize, rows };
}

/** 备份导出：读取全部短链，不使用分页 */
export async function getAllRules(env) {
  const result = await env.DB
    .prepare('SELECT * FROM rules ORDER BY last_update DESC, code ASC')
    .all();
  return (result.results || []).map(rowToRule);
}

/** 恢复前按后缀批量查询已存在记录，分块避免 D1 参数上限 */
export async function getRulesByCodes(env, codes) {
  // 恢复备份时后缀可能包含保留字符或空格，不能 trim，否则冲突检测会与备份字段不一致
  const unique = [...new Set((codes || []).map((code) => String(code ?? '')).filter((code) => code.trim()))];
  const result = new Map();
  for (let i = 0; i < unique.length; i += 50) {
    const chunk = unique.slice(i, i + 50);
    const placeholders = chunk.map(() => '?').join(',');
    const rows = await env.DB
      .prepare(`SELECT * FROM rules WHERE code IN (${placeholders})`)
      .bind(...chunk)
      .all();
    for (const row of rows.results || []) {
      const rule = rowToRule(row);
      result.set(rule.shortCode, rule);
    }
  }
  return result;
}

/** 恢复写入：完整覆盖备份中的字段；已存在时递增 version，避免并发旧快照覆盖 */
function restoreStatement(env, rule) {
  return env.DB.prepare(
    `INSERT INTO rules (code, long_url, password, access_password, client_ip, expiration, burn_after_reading, type, last_update, created_at, version)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(code) DO UPDATE SET
       long_url = excluded.long_url,
       password = excluded.password,
       access_password = excluded.access_password,
       client_ip = excluded.client_ip,
       expiration = excluded.expiration,
       burn_after_reading = excluded.burn_after_reading,
       type = excluded.type,
       last_update = excluded.last_update,
       created_at = excluded.created_at,
       version = rules.version + 1`,
  ).bind(
    rule.shortCode,
    rule.longUrl || '',
    rule.password || '',
    rule.accessPassword || '',
    rule.clientIP || '',
    rule.expiration || '',
    rule.burnAfterReading || 'false',
    rule.type || 'link',
    rule.lastUpdate || bjDateTime(),
    rule.createdAt || bjDateTime(),
    Number.isFinite(Number(rule.version)) && Number(rule.version) >= 0 ? Math.trunc(Number(rule.version)) : 0,
  );
}

export async function restoreRule(env, rule) {
  return restoreStatement(env, rule).run();
}

/** 批量恢复不冲突记录，减少 D1 往返次数；每块 50 条与删除接口保持一致 */
export async function restoreRules(env, rules) {
  const list = rules || [];
  for (let i = 0; i < list.length; i += 50) {
    await env.DB.batch(list.slice(i, i + 50).map((rule) => restoreStatement(env, rule)));
  }
  return list.length;
}

/** 批量删除，分块避免 D1 单语句参数上限（100 个） */
export async function deleteRules(env, codes) {
  const unique = [...new Set((codes || []).map((c) => String(c ?? '')).filter((c) => c.trim()))];
  let deleted = 0;
  for (let i = 0; i < unique.length; i += 50) {
    const chunk = unique.slice(i, i + 50);
    const placeholders = chunk.map(() => '?').join(',');
    const result = await env.DB.prepare(`DELETE FROM rules WHERE code IN (${placeholders})`).bind(...chunk).run();
    deleted += result.meta?.changes || 0;
  }
  return deleted;
}

/** 删除所有已过期规则；expiration 统一存北京时间字符串 */
export async function deleteExpiredRules(env) {
  const result = await env.DB
    .prepare(
      `DELETE FROM rules
       WHERE expiration IS NOT NULL AND expiration <> '' AND expiration <> 'null'
         AND datetime(expiration) <= datetime('now', '+8 hours')`,
    )
    .run();
  return result.meta?.changes || 0;
}

export async function bumpVisit(env) {
  const today = bjDate();
  return env.DB.prepare(
    `INSERT INTO stats (id, total_visits, today_visits, last_visits_date, today_new_rules, last_rules_date)
     VALUES (1, 1, 1, ?, 0, '')
     ON CONFLICT(id) DO UPDATE SET
       total_visits = stats.total_visits + 1,
       today_visits = CASE WHEN stats.last_visits_date = ? THEN stats.today_visits + 1 ELSE 1 END,
       last_visits_date = ?`,
  ).bind(today, today, today).run();
}

export async function bumpNewRule(env) {
  const today = bjDate();
  return env.DB.prepare(
    `INSERT INTO stats (id, total_visits, today_visits, last_visits_date, today_new_rules, last_rules_date)
     VALUES (1, 0, 0, '', 1, ?)
     ON CONFLICT(id) DO UPDATE SET
       today_new_rules = CASE WHEN stats.last_rules_date = ? THEN stats.today_new_rules + 1 ELSE 1 END,
       last_rules_date = ?`,
  ).bind(today, today, today).run();
}

export async function getStats(env) {
  const [countResult, statsResult] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS n FROM rules'),
    env.DB.prepare('SELECT * FROM stats WHERE id = 1'),
  ]);
  const totalRules = countResult.results?.[0]?.n || 0;
  const raw = statsResult.results?.[0] || {};
  const today = bjDate();
  return {
    totalRules,
    todayNewRules: raw.last_rules_date === today ? raw.today_new_rules || 0 : 0,
    totalVisits: raw.total_visits || 0,
    todayVisits: raw.last_visits_date === today ? raw.today_visits || 0 : 0,
  };
}

/** 备份导出统计原始值；和页面统计不同，这里不做“今天”归零 */
export async function getStatsRow(env) {
  const row = await env.DB.prepare('SELECT * FROM stats WHERE id = 1').first();
  return {
    totalVisits: Number(row?.total_visits) || 0,
    todayVisits: Number(row?.today_visits) || 0,
    lastVisitsDate: row?.last_visits_date || '',
    todayNewRules: Number(row?.today_new_rules) || 0,
    lastRulesDate: row?.last_rules_date || '',
  };
}

/** 恢复备份统计：在单条 UPSERT 中逐项取较大值，避免读写之间丢失并发访问 */
export async function restoreStatsRow(env, stats) {
  return env.DB.prepare(
    `INSERT INTO stats (id, total_visits, today_visits, last_visits_date, today_new_rules, last_rules_date)
     VALUES (1, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       total_visits = MAX(stats.total_visits, excluded.total_visits),
       today_visits = CASE WHEN excluded.today_visits > stats.today_visits
         THEN excluded.today_visits ELSE stats.today_visits END,
       last_visits_date = CASE WHEN excluded.today_visits > stats.today_visits
         THEN excluded.last_visits_date ELSE stats.last_visits_date END,
       today_new_rules = CASE WHEN excluded.today_new_rules > stats.today_new_rules
         THEN excluded.today_new_rules ELSE stats.today_new_rules END,
       last_rules_date = CASE WHEN excluded.today_new_rules > stats.today_new_rules
         THEN excluded.last_rules_date ELSE stats.last_rules_date END`,
  ).bind(
    stats.totalVisits,
    stats.todayVisits,
    stats.lastVisitsDate,
    stats.todayNewRules,
    stats.lastRulesDate,
  ).run();
}

export async function loadSettings(env) {
  const { results } = await env.DB.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const row of results || []) {
    if (SETTINGS_KEYS.has(row.key)) map[row.key] = row.value;
  }
  return map;
}

export async function saveSettings(env, entries) {
  const statements = Object.entries(entries || {})
    .filter(([key]) => SETTINGS_KEYS.has(key))
    .map(([key, value]) => env.DB
      .prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
      .bind(key, String(value ?? '').slice(0, 2000)));
  if (statements.length) await env.DB.batch(statements);
}

export async function addAuditLog(env, action, detail, ip) {
  await env.DB.prepare('INSERT INTO audit_logs (action, detail, ip, created_at) VALUES (?, ?, ?, ?)')
    .bind(String(action).slice(0, 40), truncate(detail, 500), String(ip || ''), bjDateTime())
    .run();
  // 概率性裁剪，避免日志无限增长；只保留最近约 500 条
  if (Math.random() < 0.12) {
    await env.DB.prepare(
      'DELETE FROM audit_logs WHERE id < (SELECT COALESCE(MAX(id), 0) - 500 FROM audit_logs)',
    ).run();
  }
}

export async function listAuditLogs(env, limit = 200) {
  const size = Math.min(500, Math.max(1, Number.parseInt(limit, 10) || 200));
  const { results } = await env.DB
    .prepare('SELECT id, action, detail, ip, created_at FROM audit_logs ORDER BY id DESC LIMIT ?')
    .bind(size)
    .all();
  return (results || []).map((row) => ({
    id: row.id,
    action: row.action,
    detail: row.detail,
    ip: row.ip || '',
    createdAt: row.created_at,
  }));
}

export async function clearAuditLogs(env) {
  return env.DB.prepare('DELETE FROM audit_logs').run();
}

export async function getLoginAttempt(env, key) {
  return env.DB.prepare('SELECT key, attempts, locked_until FROM login_attempts WHERE key = ?').bind(key).first();
}

/** 记录一次失败；达到 maxAttempts 后锁定 lockMs。key 支持 IP 与用户名的组合限流。 */
export async function recordLoginFailure(env, key, lockMs, maxAttempts = 5) {
  // 单条 SQL 原子累加，避免并发失败请求互相覆盖计数
  await env.DB.prepare(
    `INSERT INTO login_attempts (key, attempts, locked_until) VALUES (?, 1, 0)
     ON CONFLICT(key) DO UPDATE SET
       locked_until = CASE WHEN login_attempts.attempts + 1 >= ? THEN ? ELSE 0 END,
       attempts = CASE WHEN login_attempts.attempts + 1 >= ? THEN 0 ELSE login_attempts.attempts + 1 END`,
  ).bind(key, maxAttempts, Date.now() + lockMs, maxAttempts).run();
  const row = await getLoginAttempt(env, key);
  return { attempts: row?.attempts || 0, lockedUntil: row?.locked_until || 0 };
}

export async function clearLoginAttempts(env, keys) {
  for (const key of keys) {
    await env.DB.prepare('DELETE FROM login_attempts WHERE key = ?').bind(key).run();
  }
}

export async function countAdminUsers(env) {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM admin_users').first();
  return row?.n || 0;
}

export async function getAdminUser(env, username) {
  return env.DB.prepare('SELECT * FROM admin_users WHERE username = ?').bind(username).first();
}

export async function createAdminUser(env, user) {
  return env.DB.prepare(
    `INSERT INTO admin_users (username, password_hash, salt, iterations, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).bind(
    user.username,
    user.passwordHash,
    user.salt,
    user.iterations,
    bjDateTime(),
    bjDateTime(),
  ).run();
}

export async function updateAdminPassword(env, username, passwordHash, salt, iterations) {
  return env.DB.prepare(
    `UPDATE admin_users SET password_hash = ?, salt = ?, iterations = ?, updated_at = ? WHERE username = ?`,
  ).bind(passwordHash, salt, iterations, bjDateTime(), username).run();
}

export async function createSession(env, session) {
  return env.DB.prepare(
    `INSERT INTO admin_sessions (token_hash, username, ip, created_at, expires_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).bind(
    session.tokenHash,
    session.username,
    session.ip,
    session.createdAt,
    session.expiresAt,
    session.createdAt,
  ).run();
}

export async function getSession(env, tokenHash) {
  return env.DB.prepare('SELECT * FROM admin_sessions WHERE token_hash = ?').bind(tokenHash).first();
}

export async function touchSession(env, tokenHash, lastSeenAt, expiresAt) {
  return env.DB.prepare('UPDATE admin_sessions SET last_seen_at = ?, expires_at = ? WHERE token_hash = ?')
    .bind(lastSeenAt, expiresAt, tokenHash)
    .run();
}

export async function deleteSession(env, tokenHash) {
  return env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(tokenHash).run();
}

/** 退出所有设备时可以保留当前会话 */
export async function deleteUserSessions(env, username, exceptTokenHash = '') {
  if (exceptTokenHash) {
    return env.DB.prepare('DELETE FROM admin_sessions WHERE username = ? AND token_hash <> ?')
      .bind(username, exceptTokenHash)
      .run();
  }
  return env.DB.prepare('DELETE FROM admin_sessions WHERE username = ?').bind(username).run();
}

export async function pruneExpiredSessions(env) {
  await env.DB.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').bind(Date.now()).run();
}
