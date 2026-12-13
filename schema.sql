-- Cloudflare D1 表结构。Worker 首次请求也会自动执行等价的建表语句。
-- 手动初始化：wrangler d1 execute short-url --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS rules (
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
);

-- 旧版数据库升级（新库执行会报 duplicate column，可忽略）：
-- ALTER TABLE rules ADD COLUMN access_password TEXT NOT NULL DEFAULT '';
-- ALTER TABLE rules ADD COLUMN version INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS stats (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  total_visits INTEGER NOT NULL DEFAULT 0,
  today_visits INTEGER NOT NULL DEFAULT 0,
  last_visits_date TEXT NOT NULL DEFAULT '',
  today_new_rules INTEGER NOT NULL DEFAULT 0,
  last_rules_date TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

-- 登录失败限流：key 形如 ip:<示意IP> 或 user:<用户名>
CREATE TABLE IF NOT EXISTS login_attempts (
  key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0
);

-- 管理员账号：只保存 PBKDF2-SHA256 加盐哈希，不保存明文密码
CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  iterations INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);

-- 服务端会话：Cookie 里只有随机令牌，数据库只存其 SHA-256
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  ip TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  ip TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_rules_last_update ON rules(last_update);
CREATE INDEX IF NOT EXISTS idx_rules_expiration ON rules(expiration);
CREATE INDEX IF NOT EXISTS idx_sessions_username ON admin_sessions(username);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON admin_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);
