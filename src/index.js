// Cloudflare Worker 入口：路由、短链业务、后台 API
import {
  jsonResponse,
  textResponse,
  htmlResponse,
  svgResponse,
  redirectResponse,
  corsPreflight,
  bjDateTime,
  addMinutes,
  normalizeExpiration,
  clientIp,
  isWebSocketUpgrade,
  isSameOriginRequest,
  isValidIp,
  lookupIpGeo,
  parseUA,
  badgeSvg,
  escapeHtml,
  cssUrl,
  withCors,
} from './utils.js';
import { bgSvg, faviconSvg, ogSvg, binaryAsset, maskIconSvg, buildManifest } from './assets.js';
import { lookupMacVendor } from './mac.js';
import {
  ensureSchema,
  getRule,
  saveRule,
  updateRule,
  deleteRule,
  deleteRuleIfVersion,
  listRules,
  getAllRules,
  getRulesByCodes,
  restoreRule,
  restoreRules,
  deleteRules,
  deleteExpiredRules,
  bumpVisit,
  bumpNewRule,
  getStats,
  getStatsRow,
  restoreStatsRow,
  loadSettings,
  saveSettings,
  addAuditLog,
  listAuditLogs,
  clearAuditLogs,
  countAdminUsers,
  createAdminUser,
  updateAdminPassword,
  deleteUserSessions,
} from './db.js';
import {
  hashNewPassword,
  verifyPassword,
  issueSession,
  verifySession,
  revokeSession,
  findUser,
  loginAttemptKeys,
  loginLockRemaining,
  registerLoginFailure,
  clearLoginFailures,
  isSameOriginMutation,
  SECURE_PAGE_HEADERS,
  ACCESS_PAGE_HEADERS,
  withSessionCookie,
  withClearedSession,
  maybePruneSessions,
  getCookie,
  sha256Base64Url,
} from './auth.js';
import { renderHome } from './templates/home.js';
import { renderLogin } from './templates/login.js';
import { renderAdmin } from './templates/admin.js';
import { renderAccess } from './templates/access.js';
import { pageTemplate, iframeTemplate, insertOgTags } from './templates/pages.js';
import { socialMeta } from './templates/meta.js';
import { qrSvg } from './qr.js';

const BINARY_ROUTES = {
  '/favicon.ico': 'favicon.ico',
  '/favicon-16x16.png': 'favicon-16.png',
  '/favicon-32x32.png': 'favicon-32.png',
  '/icon-192.png': 'icon-192.png',
  '/icon-512.png': 'icon-512.png',
  '/apple-touch-icon.png': 'apple-touch-icon.png',
  '/apple-touch-icon-precomposed.png': 'apple-touch-icon.png',
  '/mstile-150.png': 'mstile-150.png',
  '/og.jpg': 'og.jpg',
};

const RESERVED_CODES = new Set([
  'api', 'admin', 'admin-auth', 'admin-logout',
  'bg', 'bg.svg', 'favicon.ico', 'favicon.svg', 'favicon-16x16.png', 'favicon-32x32.png',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'apple-touch-icon-precomposed.png',
  'mask-icon.svg', 'mstile-150.png', 'og.svg', 'og.jpg', 'browserconfig.xml', 'site.webmanifest',
  'qr.svg', 'robots.txt', 'healthz', 'sitemap.xml',
]);

const VALID_TYPES = new Set(['link', 'html', 'text', 'page', 'iframe']);
const MAX_CODE_LENGTH = 120;
const MIN_RULE_PASSWORD_LENGTH = 4;
const MAX_RULE_PASSWORD_LENGTH = 120;
const MAX_ACCESS_PASSWORD_LENGTH = 200;
const MAX_CONTENT_LENGTH = 100000;
const MAX_RESTORE_RULES = 10000;
const MAX_RESTORE_CONTENT = 20 * 1024 * 1024;
// 用户提交的 HTML 和排版页使用 sandbox 隔离：脚本仍可运行，但不能读取本站 Cookie
// 或 localStorage，避免登录页保存的账号密码被同源短链页面窃取
const USER_HTML_CSP = 'sandbox allow-scripts allow-forms allow-popups allow-modals allow-downloads allow-top-navigation-by-user-activation';
// 要求随机后缀至少 6 位；这里保留 8 位，降低碰撞概率
const RANDOM_CODE_LENGTH = 8;
const RANDOM_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

function adminEnabled(env) {
  const value = String(env.ADMIN_ENABLED || '').toLowerCase();
  return value === 'true' || value === '1';
}

function isJsonObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** 校验备份中的单条规则；备份可能来自旧版本，只限制危险字段和长度 */
function normalizeRestoreRule(raw, index) {
  if (!isJsonObject(raw)) throw new Error(`第 ${index + 1} 条记录格式不正确`);
  // 备份导入必须无损：不 trim 后缀，避免带空格的旧记录在导入后发生变化
  const shortCode = String(raw.shortCode ?? raw.code ?? '');
  if (!shortCode.trim()) throw new Error(`第 ${index + 1} 条记录缺少后缀`);
  if (shortCode.length > MAX_CODE_LENGTH) throw new Error(`第 ${index + 1} 条记录后缀过长`);
  if (shortCode.includes('/') || RESERVED_CODES.has(shortCode)) {
    throw new Error(`第 ${index + 1} 条记录后缀不可用：${shortCode}`);
  }
  const longUrl = String(raw.longUrl ?? raw.long_url ?? '');
  if (!longUrl.trim()) throw new Error(`第 ${index + 1} 条记录内容为空`);
  if (longUrl.length > MAX_CONTENT_LENGTH) throw new Error(`第 ${index + 1} 条记录内容过长`);
  const password = String(raw.password ?? '');
  const accessPassword = String(raw.accessPassword ?? raw.access_password ?? '');
  if (password.length > MAX_RULE_PASSWORD_LENGTH) throw new Error(`第 ${index + 1} 条记录后缀密码过长`);
  if (accessPassword.length > MAX_ACCESS_PASSWORD_LENGTH) throw new Error(`第 ${index + 1} 条记录访问密码过长`);
  const type = String(raw.type || 'link');
  if (!VALID_TYPES.has(type)) throw new Error(`第 ${index + 1} 条记录类型无效`);
  const expiration = normalizeExpiration(raw.expiration);
  const rawExpiration = String(raw.expiration ?? '').trim();
  if (rawExpiration && rawExpiration !== 'null' && !expiration) {
    throw new Error(`第 ${index + 1} 条记录到期时间格式无效`);
  }
  const burn = raw.burnAfterReading === true || raw.burnAfterReading === 'true' ? 'true' : 'false';
  // version 是乐观锁字段；备份恢复保留原值，冲突处理时再由数据库递增
  const versionValue = Number(raw.version);
  const version = Number.isFinite(versionValue) && versionValue >= 0 ? Math.trunc(versionValue) : 0;
  return {
    shortCode,
    longUrl,
    password,
    accessPassword,
    clientIP: String(raw.clientIP ?? raw.client_ip ?? ''),
    expiration,
    burnAfterReading: burn,
    type,
    lastUpdate: String(raw.lastUpdate ?? raw.last_update ?? ''),
    createdAt: String(raw.createdAt ?? raw.created_at ?? ''),
    version,
  };
}

function validateRestorePayload(body) {
  if (!isJsonObject(body) || body.format !== 'short-url-backup' || !Array.isArray(body.rules)) {
    throw new Error('备份格式不匹配，请选择本站导出的备份文件');
  }
  if (body.rules.length === 0) throw new Error('备份文件中没有可导入的数据');
  if (body.rules.length > MAX_RESTORE_RULES) throw new Error(`单次最多导入 ${MAX_RESTORE_RULES} 条记录`);
  const seen = new Set();
  const rules = body.rules.map((raw, index) => {
    const rule = normalizeRestoreRule(raw, index);
    if (seen.has(rule.shortCode)) throw new Error(`备份中存在重复后缀：${rule.shortCode}`);
    seen.add(rule.shortCode);
    return rule;
  });
  if (JSON.stringify(rules).length > MAX_RESTORE_CONTENT) throw new Error('备份内容过大');
  return rules;
}

/** 备份附带的统计是原始计数，不按“今天”归零；旧备份没有该字段时返回 null */
function normalizeRestoreStats(raw) {
  if (raw === undefined || raw === null) return null;
  if (!isJsonObject(raw)) throw new Error('备份中的统计格式不正确');
  function count(value, label) {
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) throw new Error(`备份统计字段不正确：${label}`);
    return Math.trunc(number);
  }
  function text(value) {
    return String(value ?? '').slice(0, 40);
  }
  return {
    totalVisits: count(raw.totalVisits ?? raw.total_visits, 'totalVisits'),
    todayVisits: count(raw.todayVisits ?? raw.today_visits, 'todayVisits'),
    lastVisitsDate: text(raw.lastVisitsDate ?? raw.last_visits_date),
    todayNewRules: count(raw.todayNewRules ?? raw.today_new_rules, 'todayNewRules'),
    lastRulesDate: text(raw.lastRulesDate ?? raw.last_rules_date),
  };
}

/** 开关值兼容 JSON 布尔、1/0 和 true/false 文本；非法值回落到当前设置 */
function parseToggle(value, fallback = true) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value !== 'string') return fallback;
  const text = value.trim().toLowerCase();
  if (!text) return fallback;
  if (['1', 'true', 'on', 'yes', 'show'].includes(text)) return true;
  if (['0', 'false', 'off', 'no', 'hide', 'hidden'].includes(text)) return false;
  return fallback;
}

/** 只恢复站点设置中的已知字段；旧备份没有 settings 时保持当前设置 */
function normalizeRestoreSettings(raw) {
  if (raw === undefined || raw === null) return null;
  if (!isJsonObject(raw)) throw new Error('备份中的站点设置格式不正确');
  const map = {};
  if (Object.prototype.hasOwnProperty.call(raw, 'site_name')) map.site_name = String(raw.site_name ?? '');
  if (Object.prototype.hasOwnProperty.call(raw, 'siteName')) map.site_name = String(raw.siteName ?? '');
  if (Object.prototype.hasOwnProperty.call(raw, 'email')) map.email = String(raw.email ?? '');
  if (Object.prototype.hasOwnProperty.call(raw, 'img')) map.img = String(raw.img ?? '');
  if (Object.prototype.hasOwnProperty.call(raw, 'show_ip_geo')) {
    map.show_ip_geo = parseToggle(raw.show_ip_geo, true) ? '1' : '0';
  }
  if (Object.prototype.hasOwnProperty.call(raw, 'showIpGeo')) {
    map.show_ip_geo = parseToggle(raw.showIpGeo, true) ? '1' : '0';
  }
  if (Object.prototype.hasOwnProperty.call(raw, 'show_browser')) {
    map.show_browser = parseToggle(raw.show_browser, true) ? '1' : '0';
  }
  if (Object.prototype.hasOwnProperty.call(raw, 'showBrowser')) {
    map.show_browser = parseToggle(raw.showBrowser, true) ? '1' : '0';
  }
  return map;
}

function randomCode(length = RANDOM_CODE_LENGTH) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const byte of bytes) out += RANDOM_ALPHABET[byte % RANDOM_ALPHABET.length];
  return out;
}

/** 代理 POST/PUT 时屏蔽本机与内网地址，避免被当成 SSRF 跳板 */
function isPrivateIpv4(a, b, c) {
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
  if (a === 198 && b === 51 && c === 100) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  return false;
}

function isPrivateHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  if (host === '::' || host === '::1' || host === '0.0.0.0') return true;
  // IPv4-mapped IPv6 在 URL 里会被规范化成 ::ffff:7f00:1 这类十六进制形式
  const mapped = host.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
  if (mapped) {
    const high = Number.parseInt(mapped[1], 16);
    const low = Number.parseInt(mapped[2], 16);
    return isPrivateIpv4(high >> 8, high & 255, low >> 8);
  }
  const v4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) return isPrivateIpv4(Number(v4[1]), Number(v4[2]), Number(v4[3]));
  // 只对 IPv6 字面量判断 ULA / link-local，避免误伤 fc.example.com 这类域名
  return host.includes(':') && /^(fc|fd|fe80)/i.test(host);
}

async function getSiteSettings(env) {
  const saved = await loadSettings(env);
  const baseSiteName = String(env.SITE_NAME || '').trim() || '简短分享';
  const baseEmail = String(env.EMAIL || '').trim();
  const baseImg = String(env.IMG || '');
  return {
    siteName: saved.site_name !== undefined ? (saved.site_name || baseSiteName) : baseSiteName,
    email: saved.email !== undefined ? saved.email : baseEmail,
    img: saved.img !== undefined ? saved.img : baseImg,
    showIpGeo: parseToggle(saved.show_ip_geo, true),
    showBrowser: parseToggle(saved.show_browser, true),
  };
}

// isolate 内只初始化一次管理员账号；密码哈希较慢，避免每次请求重复计算
let bootstrapPromise = null;
function ensureAdminAccount(env) {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      if ((await countAdminUsers(env)) > 0) return;
      const username = String(env.ADMIN_USERNAME || 'admin').trim() || 'admin';
      const password = String(env.ADMIN_PASSWORD || 'admin');
      const { passwordHash, salt, iterations } = await hashNewPassword(env, password);
      try {
        await createAdminUser(env, { username, passwordHash, salt, iterations });
      } catch (error) {
        // 并发初始化时另一个 isolate 可能已经创建，忽略唯一键冲突
        if (!String(error?.message || '').includes('UNIQUE')) throw error;
      }
      if (password === 'admin' || password.length < 8) {
        await addAuditLog(env, 'settings', '初始管理员使用了弱密码，请在后台“站点设置 → 账号安全”中修改', 'system');
      }
    })().catch((error) => {
      bootstrapPromise = null;
      throw error;
    });
  }
  return bootstrapPromise;
}

function withSecurePageHeaders(response, headers = SECURE_PAGE_HEADERS) {
  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }
  return response;
}

/** 首页/后台的账号密码登录 */
async function handleAuth(request, env) {
  if (!adminEnabled(env)) return textResponse('管理后台未启用', 404);
  await ensureAdminAccount(env);

  if (request.method === 'GET') {
    const session = await verifySession(request, env);
    if (session) return redirectResponse('/admin', 303);
    return withSecurePageHeaders(htmlResponse(renderLogin({
      siteName: (await getSiteSettings(env)).siteName,
      error: '',
    })));
  }
  if (request.method !== 'POST') return textResponse('方法不允许', 405);

  // 登录表单可以被跨站提交，校验来源防止登录 CSRF；代理改写 Host 时用 same-origin 兜底
  if (!isSameOriginRequest(request)) {
    console.warn('登录来源校验失败：' + JSON.stringify({
      origin: request.headers.get('Origin'),
      host: request.headers.get('Host'),
      urlHost: new URL(request.url).host,
      forwardedHost: request.headers.get('X-Forwarded-Host'),
      fetchSite: request.headers.get('Sec-Fetch-Site'),
    }));
    return textResponse('非法请求来源', 403);
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return withSecurePageHeaders(htmlResponse(renderLogin({
      siteName: (await getSiteSettings(env)).siteName,
      error: '表单格式错误，请重试',
    }), 400));
  }
  const username = String(form.get('username') || '').trim();
  const password = String(form.get('password') || '');
  const ip = clientIp(request);
  const keys = loginAttemptKeys(ip, username);
  const siteName = (await getSiteSettings(env)).siteName;

  const lockedMs = await loginLockRemaining(env, keys);
  if (lockedMs > 0) {
    await addAuditLog(env, 'login-fail', `账号 ${username} 因连续失败被临时锁定`, ip);
    const minutes = Math.max(1, Math.ceil(lockedMs / 60000));
    return withSecurePageHeaders(htmlResponse(renderLogin({
      siteName,
      error: `连续输错次数过多，请 ${minutes} 分钟后再试`,
    }), 429));
  }

  const user = username ? await findUser(env, username) : null;
  const ok = await verifyPassword(env, user, password);
  if (!ok) {
    await registerLoginFailure(env, keys);
    await addAuditLog(env, 'login-fail', `账号 ${username || '(空)'} 登录失败`, ip);
    const remaining = await loginLockRemaining(env, keys);
    return withSecurePageHeaders(htmlResponse(renderLogin({
      siteName,
      error: remaining > 0 ? '连续输错次数过多，请 15 分钟后再试' : '账号或密码错误',
    }), remaining > 0 ? 429 : 401));
  }

  await clearLoginFailures(env, keys);
  await maybePruneSessions(env);
  const { token } = await issueSession(env, user.username, request);
  await addAuditLog(env, 'login-ok', `账号 ${user.username} 登录成功`, ip);
  const response = new Response(null, {
    status: 303,
    headers: { Location: '/admin', 'Cache-Control': 'no-store' },
  });
  return withSessionCookie(response, request, env, token);
}

async function handleLogout(request, env) {
  if (!adminEnabled(env)) return textResponse('管理后台未启用', 404);
  const session = await verifySession(request, env);
  if (session) {
    await revokeSession(env, session);
    await addAuditLog(env, 'logout', `账号 ${session.username} 退出登录`, clientIp(request));
  }
  const response = redirectResponse('/admin-auth', 303);
  return withClearedSession(response, request);
}

async function requireSession(request, env) {
  if (!adminEnabled(env)) return null;
  await ensureAdminAccount(env);
  return verifySession(request, env);
}

/** 后台 API 入口：统一鉴权、CSRF 校验，返回 JSON */
async function handleAdminApi(request, env, session, url) {
  if (!isSameOriginMutation(request)) {
    return jsonResponse({ error: '非法请求来源' }, 403);
  }
  const path = url.pathname;
  const ip = clientIp(request);

  if (request.method === 'GET' && path === '/admin/api/stats') {
    return jsonResponse(await getStats(env));
  }

  if (request.method === 'GET' && path === '/admin/api/backup') {
    const rules = await getAllRules(env);
    const settings = await getSiteSettings(env);
    const stats = await getStatsRow(env);
    const now = bjDateTime();
    return jsonResponse({
      format: 'short-url-backup',
      version: 1,
      siteName: settings.siteName,
      date: now.slice(0, 10),
      exportedAt: now,
      count: rules.length,
      rules,
      stats,
      settings: {
        site_name: settings.siteName,
        email: settings.email,
        img: settings.img,
        show_ip_geo: settings.showIpGeo ? '1' : '0',
        show_browser: settings.showBrowser ? '1' : '0',
      },
    });
  }

  if (request.method === 'POST' && path === '/admin/api/restore') {
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: '备份文件不是有效的 JSON' }, 400);
    }
    let rules;
    try {
      rules = validateRestorePayload(body);
    } catch (error) {
      return jsonResponse({ error: error.message }, 400);
    }
    let stats;
    let settings;
    try {
      stats = normalizeRestoreStats(body.stats);
      settings = normalizeRestoreSettings(body.settings);
    } catch (error) {
      return jsonResponse({ error: error.message }, 400);
    }
    const currentSettings = await getSiteSettings(env);
    const currentSettingsSnapshot = {
      site_name: currentSettings.siteName,
      email: currentSettings.email,
      img: currentSettings.img,
      show_ip_geo: currentSettings.showIpGeo ? '1' : '0',
      show_browser: currentSettings.showBrowser ? '1' : '0',
    };
    let incomingSettings = null;
    let settingsConflict = null;
    if (settings) {
      incomingSettings = {
        site_name: Object.prototype.hasOwnProperty.call(settings, 'site_name')
          ? settings.site_name : currentSettingsSnapshot.site_name,
        email: Object.prototype.hasOwnProperty.call(settings, 'email')
          ? settings.email : currentSettingsSnapshot.email,
        img: Object.prototype.hasOwnProperty.call(settings, 'img')
          ? settings.img : currentSettingsSnapshot.img,
        show_ip_geo: Object.prototype.hasOwnProperty.call(settings, 'show_ip_geo')
          ? settings.show_ip_geo : currentSettingsSnapshot.show_ip_geo,
        show_browser: Object.prototype.hasOwnProperty.call(settings, 'show_browser')
          ? settings.show_browser : currentSettingsSnapshot.show_browser,
      };
      if (incomingSettings.site_name !== currentSettingsSnapshot.site_name
          || incomingSettings.email !== currentSettingsSnapshot.email
          || incomingSettings.img !== currentSettingsSnapshot.img
          || incomingSettings.show_ip_geo !== currentSettingsSnapshot.show_ip_geo
          || incomingSettings.show_browser !== currentSettingsSnapshot.show_browser) {
        settingsConflict = { incoming: incomingSettings, existing: currentSettingsSnapshot };
      }
    }
    const existing = await getRulesByCodes(env, rules.map((rule) => rule.shortCode));
    const conflicts = [];
    const fresh = [];
    for (const rule of rules) {
      const current = existing.get(rule.shortCode);
      if (current) conflicts.push({ code: rule.shortCode, incoming: rule, existing: current });
      else fresh.push(rule);
    }
    let imported = 0;
    if (fresh.length) {
      imported = await restoreRules(env, fresh);
    }
    if (stats) await restoreStatsRow(env, stats);
    if (imported) {
      await addAuditLog(env, 'restore', `从备份导入 ${imported} 条短链，待处理冲突 ${conflicts.length} 条`, ip);
    }
    return jsonResponse({ ok: true, total: rules.length, imported, conflicts, settingsConflict });
  }

  if (request.method === 'POST' && path === '/admin/api/restore/settings') {
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: '请求体不是有效的 JSON' }, 400);
    }
    if (!isJsonObject(body) || !['backup', 'existing'].includes(body.action)) {
      return jsonResponse({ error: '设置处理方式无效' }, 400);
    }
    if (body.action === 'existing') return jsonResponse({ ok: true, imported: 0 });
    let settings;
    try {
      settings = normalizeRestoreSettings(body.settings);
    } catch (error) {
      return jsonResponse({ error: error.message }, 400);
    }
    if (!settings || !Object.keys(settings).length) {
      return jsonResponse({ error: '备份中没有站点设置' }, 400);
    }
    await saveSettings(env, settings);
    await addAuditLog(env, 'settings', '从备份恢复站点设置', ip);
    return jsonResponse({ ok: true, imported: 1 });
  }

  if (request.method === 'POST' && path === '/admin/api/restore/conflict') {
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: '请求体不是有效的 JSON' }, 400);
    }
    if (!isJsonObject(body) || !['backup', 'existing'].includes(body.action)) {
      return jsonResponse({ error: '冲突处理方式无效' }, 400);
    }
    if (body.action === 'existing') {
      return jsonResponse({ ok: true, imported: 0 });
    }
    let rule;
    try {
      rule = normalizeRestoreRule(body.rule, 0);
    } catch (error) {
      return jsonResponse({ error: error.message }, 400);
    }
    await restoreRule(env, rule);
    await addAuditLog(env, 'restore', `处理冲突并导入后缀 ${rule.shortCode}`, ip);
    return jsonResponse({ ok: true, imported: 1 });
  }

  if (path === '/admin/api/rules' && request.method === 'GET') {
    const data = await listRules(env, {
      q: url.searchParams.get('q') || '',
      type: url.searchParams.get('type') || '',
      sort: url.searchParams.get('sort') || 'last_update',
      order: url.searchParams.get('order') || 'desc',
      page: url.searchParams.get('page') || 1,
      pageSize: url.searchParams.get('pageSize') || 10,
    });
    return jsonResponse(data);
  }

  if (path === '/admin/api/rules' && request.method === 'PUT') {
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: '请求体不是有效的 JSON' }, 400);
    }
    if (!isJsonObject(body)) return jsonResponse({ error: '请求体必须是 JSON 对象' }, 400);
    const code = String(body.shortCode || '');
    if (!code.trim() || code.includes('/')) return jsonResponse({ error: '后缀无效' }, 400);
    const existing = await getRule(env, code);
    if (!existing) return jsonResponse({ error: '规则不存在' }, 404);
    const longUrl = String(body.longUrl ?? '');
    if (!longUrl.trim()) return jsonResponse({ error: '内容不能为空' }, 400);
    const type = String(body.type || 'link');
    if (!VALID_TYPES.has(type)) return jsonResponse({ error: '类型无效' }, 400);
    // 与公开接口保持一致：链接类内容没有协议时自动补 http://
    const linkText = longUrl.trim();
    const normalizedLongUrl = type === 'link' || type === 'iframe'
      ? (/^https?:\/\//i.test(linkText) ? linkText : 'http://' + linkText)
      : longUrl;
    if (normalizedLongUrl.length > MAX_CONTENT_LENGTH) {
      return jsonResponse({ error: `内容不能超过 ${MAX_CONTENT_LENGTH} 个字符` }, 400);
    }
    let expiration = '';
    const rawExpiration = body.expiration;
    if (rawExpiration !== undefined && rawExpiration !== null && String(rawExpiration).trim() !== '') {
      expiration = normalizeExpiration(rawExpiration);
      if (!expiration) return jsonResponse({ error: '到期时间格式应为 YYYY-MM-DD HH:mm:ss' }, 400);
    }
    // 未传密码字段时保留原值，避免部分更新误清空；显式传空字符串才会清除
    const password = body.password === undefined ? existing.password : String(body.password ?? '');
    if (password.length > MAX_RULE_PASSWORD_LENGTH) {
      return jsonResponse({ error: `后缀密码不能超过 ${MAX_RULE_PASSWORD_LENGTH} 个字符` }, 400);
    }
    // 旧规则已存在的短密码允许保留；修改为新密码时必须至少 4 位
    if (password && password.length < MIN_RULE_PASSWORD_LENGTH && password !== existing.password) {
      return jsonResponse({ error: '后缀密码至少 4 位' }, 400);
    }
    const rawAccessPassword = body.accessPassword === undefined
      ? existing.accessPassword
      : String(body.accessPassword ?? '');
    if (rawAccessPassword.length > MAX_ACCESS_PASSWORD_LENGTH
        && rawAccessPassword !== existing.accessPassword) {
      return jsonResponse({ error: `访问密码不能超过 ${MAX_ACCESS_PASSWORD_LENGTH} 个字符` }, 400);
    }
    const accessPassword = rawAccessPassword;
    if (accessPassword && accessPassword.length < MIN_RULE_PASSWORD_LENGTH
        && accessPassword !== existing.accessPassword) {
      return jsonResponse({ error: '访问密码至少 4 位' }, 400);
    }
    const updated = await updateRule(env, {
      shortCode: code,
      longUrl: normalizedLongUrl,
      password,
      accessPassword,
      expiration,
      burnAfterReading: String(body.burnAfterReading ?? 'false') === 'true' ? 'true' : 'false',
      type,
      expectedVersion: existing.version,
    });
    if ((updated.meta?.changes || 0) === 0) {
      return jsonResponse({ error: '记录已被其他操作修改，请刷新后重试' }, 409);
    }
    await addAuditLog(env, 'edit', `编辑后缀 ${code}`, ip);
    return jsonResponse({ ok: true });
  }

  if (path === '/admin/api/rules' && request.method === 'DELETE') {
    const code = String(url.searchParams.get('code') || '');
    if (!code.trim()) return jsonResponse({ error: '缺少后缀参数' }, 400);
    const result = await deleteRule(env, code);
    const deleted = result.meta?.changes || 0;
    if (deleted) await addAuditLog(env, 'delete', `删除后缀 ${code}`, ip);
    return jsonResponse({ deleted });
  }

  if (path === '/admin/api/rules/batch-delete' && request.method === 'POST') {
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: '请求体不是有效的 JSON' }, 400);
    }
    if (!isJsonObject(body)) return jsonResponse({ error: '请求体必须是 JSON 对象' }, 400);
    const codes = Array.isArray(body.codes) ? body.codes.slice(0, 5000) : [];
    if (!codes.length) return jsonResponse({ error: '没有选中任何短链' }, 400);
    const deleted = await deleteRules(env, codes);
    await addAuditLog(env, 'batch-delete', `批量删除 ${deleted} 条（提交 ${codes.length} 条）`, ip);
    return jsonResponse({ deleted });
  }

  if (path === '/admin/api/rules/delete-expired' && request.method === 'POST') {
    const deleted = await deleteExpiredRules(env);
    await addAuditLog(env, 'delete-expired', `清理过期短链 ${deleted} 条`, ip);
    return jsonResponse({ deleted });
  }

  if (path === '/admin/api/ip-geo' && request.method === 'POST') {
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: '请求体不是有效的 JSON' }, 400);
    }
    if (!isJsonObject(body)) return jsonResponse({ error: '请求体必须是 JSON 对象' }, 400);
    const code = String(body.shortCode || '').trim();
    const ipValue = String(body.ip || '').trim();
    if (ipValue) {
      if (!isValidIp(ipValue)) return jsonResponse({ error: 'IP 格式不正确' }, 400);
      const geo = await lookupIpGeo(ipValue);
      return jsonResponse({ geo: geo || '' });
    }
    if (!code) return jsonResponse({ error: '缺少后缀或 IP 参数' }, 400);
    const rule = await getRule(env, code);
    if (!rule) return jsonResponse({ error: '规则不存在' }, 404);
    if (!isValidIp(rule.clientIP)) {
      return jsonResponse({ error: '该记录没有可查询的客户端 IP' }, 404);
    }
    const geo = await lookupIpGeo(rule.clientIP);
    return jsonResponse({ geo: geo || '' });
  }

  if (path === '/admin/api/logs' && request.method === 'GET') {
    return jsonResponse({ logs: await listAuditLogs(env, 200) });
  }

  if (path === '/admin/api/logs' && request.method === 'DELETE') {
    await clearAuditLogs(env);
    await addAuditLog(env, 'clear-logs', '清空操作日志', ip);
    return jsonResponse({ ok: true });
  }

  if (path === '/admin/api/settings' && request.method === 'GET') {
    return jsonResponse(await getSiteSettings(env));
  }

  if (path === '/admin/api/settings' && request.method === 'PUT') {
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: '请求体不是有效的 JSON' }, 400);
    }
    if (!isJsonObject(body)) return jsonResponse({ error: '请求体必须是 JSON 对象' }, 400);
    const siteName = String(body.siteName || '').trim().slice(0, 40)
      || String(env.SITE_NAME || '简短分享').trim().slice(0, 40)
      || '简短分享';
    const email = Array.from(String(body.email || '').trim()).slice(0, 120).join('');
    const img = String(body.img || '').trim().slice(0, 2000);
    const currentSettings = await getSiteSettings(env);
    const showIpGeo = parseToggle(
      Object.prototype.hasOwnProperty.call(body, 'showIpGeo') ? body.showIpGeo : body.show_ip_geo,
      currentSettings.showIpGeo,
    );
    const showBrowser = parseToggle(
      Object.prototype.hasOwnProperty.call(body, 'showBrowser') ? body.showBrowser : body.show_browser,
      currentSettings.showBrowser,
    );
    await saveSettings(env, {
      site_name: siteName,
      email,
      img,
      show_ip_geo: showIpGeo ? '1' : '0',
      show_browser: showBrowser ? '1' : '0',
    });
    await addAuditLog(env, 'settings',
      `更新站点设置（联系方式 ${email || '空'}，背景 ${img || '内置渐变'}，页脚徽章 IP${showIpGeo ? '开' : '关'}/浏览器${showBrowser ? '开' : '关'}）`, ip);
    return jsonResponse({ ok: true, siteName, email, img, showIpGeo, showBrowser });
  }

  if (path === '/admin/api/password' && request.method === 'POST') {
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: '请求体不是有效的 JSON' }, 400);
    }
    if (!isJsonObject(body)) return jsonResponse({ error: '请求体必须是 JSON 对象' }, 400);
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    if (newPassword.length < 4) return jsonResponse({ error: '新密码至少 4 位' }, 400);
    if (newPassword.length > 200) return jsonResponse({ error: '新密码过长' }, 400);
    const user = await findUser(env, session.username);
    if (!user) return jsonResponse({ error: '账号不存在' }, 401);
    if (!(await verifyPassword(env, user, currentPassword))) {
      await addAuditLog(env, 'login-fail', `账号 ${session.username} 修改密码时校验失败`, ip);
      return jsonResponse({ error: '当前密码不正确' }, 400);
    }
    const { passwordHash, salt, iterations } = await hashNewPassword(env, newPassword);
    await updateAdminPassword(env, user.username, passwordHash, salt, iterations);
    // 保留当前会话，撤销其它设备
    await deleteUserSessions(env, user.username, session.tokenHash);
    await addAuditLog(env, 'settings', '修改登录密码，其他设备会话已失效', ip);
    return jsonResponse({ ok: true });
  }

  if (path === '/admin/api/logout-all' && request.method === 'POST') {
    await deleteUserSessions(env, session.username, '');
    await addAuditLog(env, 'logout', `账号 ${session.username} 退出所有设备`, ip);
    return withClearedSession(jsonResponse({ ok: true }), request);
  }

  return jsonResponse({ error: '接口不存在' }, 404);
}

/** 公开创建/更新接口，字段与返回结构保持原项目一致 */
async function handlePublicApi(request, env, url) {
  if (request.method !== 'POST') return jsonResponse({ error: '仅支持 POST' }, 405);
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: '请求体不是有效的 JSON' }, 400);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonResponse({ error: '请求体必须是 JSON 对象' }, 400);
  }

  // 先校验内容，再进行随机后缀的 D1 查询；空内容请求不消耗数据库查询
  let longUrl = String(body.longUrl ?? '');
  const type = String(body.type ?? '');
  if (!VALID_TYPES.has(type)) {
    return jsonResponse({ error: '错误！type 必须是 link、html、text、page 或 iframe。' }, 400);
  }
  if (!longUrl.trim()) {
    return jsonResponse({ error: '错误！内容不能为空。' }, 400);
  }
  if (type === 'link' || type === 'iframe') {
    longUrl = longUrl.trim();
    if (!/^https?:\/\//i.test(longUrl)) longUrl = 'http://' + longUrl;
  }
  if (longUrl.length > MAX_CONTENT_LENGTH) {
    return jsonResponse({ error: `错误！内容不能超过 ${MAX_CONTENT_LENGTH} 个字符。` }, 400);
  }

  let code = String(body.shortCode ?? '').trim();
  if (code.length > MAX_CODE_LENGTH) {
    return jsonResponse({ error: `错误！后缀长度不能超过 ${MAX_CODE_LENGTH} 个字符。` }, 400);
  }
  if (code.includes('/')) {
    return jsonResponse({ error: '错误！后缀里不能包含 / 符号。' }, 400);
  }
  if (code === 'api') {
    return jsonResponse({ error: '错误！该后缀是api调用，请使用其他后缀。' }, 400);
  }
  if (code === 'admin' || code === 'admin-auth' || RESERVED_CODES.has(code)) {
    return jsonResponse({ error: '错误！该后缀已经被使用，请使用正确的后缀密码修改或使用其他后缀。' }, 400);
  }
  if (!code) {
    for (let i = 0; i < 5 && !code; i++) {
      const candidate = randomCode();
      if (!(await getRule(env, candidate))) code = candidate;
    }
    if (!code) return jsonResponse({ error: '生成后缀失败，请重试' }, 500);
  }

  const existing = await getRule(env, code);
  const password = String(body.password ?? '');
  if (password.length > MAX_RULE_PASSWORD_LENGTH) {
    return jsonResponse({ error: `错误！后缀密码不能超过 ${MAX_RULE_PASSWORD_LENGTH} 个字符。` }, 400);
  }
  if (existing && existing.password && existing.password !== password) {
    return jsonResponse({ error: '密码错误！该后缀已经被使用，请使用正确的后缀密码修改或使用其他后缀。' }, 400);
  }
  // 旧规则已存在的短密码允许继续沿用，新设置或修改后的密码至少 4 位
  if (password && password.length < MIN_RULE_PASSWORD_LENGTH
      && !(existing && existing.password === password)) {
    return jsonResponse({ error: '错误！后缀密码至少 4 位。' }, 400);
  }
  // 访问密码：显式传入空字符串表示清除；未传时旧规则保持原值，避免误清空
  const accessProvided = body.accessPassword !== undefined || body.access_password !== undefined;
  const rawAccessPassword = accessProvided
    ? String(body.accessPassword ?? body.access_password ?? '')
    : (existing ? existing.accessPassword : '');
  if (rawAccessPassword.length > MAX_ACCESS_PASSWORD_LENGTH
      && rawAccessPassword !== (existing ? existing.accessPassword : '')) {
    return jsonResponse({ error: `错误！访问密码不能超过 ${MAX_ACCESS_PASSWORD_LENGTH} 个字符。` }, 400);
  }
  const accessPassword = rawAccessPassword;
  // 旧规则已存在的短访问密码允许沿用，新设置或修改后的访问密码至少 4 位
  if (accessPassword && accessPassword.length < MIN_RULE_PASSWORD_LENGTH
      && !(existing && existing.accessPassword === accessPassword)) {
    return jsonResponse({ error: '错误！访问密码至少 4 位。' }, 400);
  }

  let expiration = '';
  const rawExpiration = body.expiration;
  if (rawExpiration !== undefined && rawExpiration !== null && String(rawExpiration).trim() !== '') {
    const minutesText = String(rawExpiration).trim();
    if (!/^-?\d+$/.test(minutesText)) {
      return jsonResponse({ error: 'expiration must be a valid number' }, 400);
    }
    const minutes = Number.parseInt(minutesText, 10);
    // 限制在 10 年内，避免超大数字导致 Date 溢出并返回 500
    if (!Number.isFinite(minutes) || Math.abs(minutes) > 10 * 366 * 24 * 60) {
      return jsonResponse({ error: '有效期超出范围' }, 400);
    }
    expiration = addMinutes(minutes);
  }

  const lastUpdate = bjDateTime();
  const burnAfterReading = String(body.burn_after_reading ?? '');
  const saved = await saveRule(env, {
    shortCode: code,
    longUrl,
    password,
    accessPassword,
    clientIP: clientIp(request),
    expiration,
    burnAfterReading,
    type,
    lastUpdate,
    createdAt: lastUpdate,
    // 并发创建/覆盖时，只有密码和读取到的版本都匹配才允许写入
    expectedPassword: existing ? existing.password : password,
    expectedVersion: existing ? existing.version : -1,
  });
  if ((saved.meta?.changes || 0) === 0) {
    return jsonResponse({ error: '后缀已被其他请求修改，请刷新后重试或提供正确的后缀密码' }, 409);
  }

  if (!existing) {
    try {
      await bumpNewRule(env);
    } catch {
      // 统计失败不影响短链创建本身
    }
  }

  return jsonResponse({
    type,
    short_url: `${url.origin}/${encodeURIComponent(code)}`,
    URL_NAME: code,
  });
}

function buildShortTarget(rule, extra, search) {
  let target = String(rule.longUrl || '');
  let hash = '';
  const hashIndex = target.indexOf('#');
  if (hashIndex !== -1) {
    hash = target.slice(hashIndex);
    target = target.slice(0, hashIndex);
  }
  let baseQuery = '';
  const queryIndex = target.indexOf('?');
  if (queryIndex !== -1) {
    baseQuery = target.slice(queryIndex + 1);
    target = target.slice(0, queryIndex);
  }
  if (extra) {
    if (target.endsWith('/') && extra.startsWith('/')) {
      extra = extra.replace(/^\//, '');
    } else if (!target.endsWith('/') && !extra.startsWith('/')) {
      extra = '/' + extra;
    }
    target += extra;
  }
  const parts = [];
  if (baseQuery) parts.push(baseQuery.replace(/&+$/, ''));
  const incoming = String(search || '').replace(/^\?/, '').replace(/^&+/, '');
  if (incoming) parts.push(incoming);
  return target + (parts.length ? '?' + parts.join('&') : '') + hash;
}

function websocketTarget(target) {
  if (/^http:\/\//i.test(target)) return 'ws://' + target.replace(/^http:\/\//i, '');
  if (/^https:\/\//i.test(target)) return 'wss://' + target.replace(/^https:\/\//i, '');
  if (/^wss?:\/\//i.test(target)) return target;
  return 'ws://' + target;
}

/** 只移除值等于访问密码的 password/pwd 参数，避免访问密码泄露；值不同的同名参数属于目标地址自身业务参数，原样保留 */
function stripAccessSearch(search, password) {
  const result = new URLSearchParams();
  for (const [key, value] of new URLSearchParams(search)) {
    if ((key === 'password' || key === 'pwd') && value === password) continue;
    result.append(key, value);
  }
  const text = result.toString();
  return text ? '?' + text : '';
}

async function accessCookieName(code) {
  const digest = await sha256Base64Url('access-name:' + code);
  return 'su_a_' + digest.slice(0, 16);
}

async function accessToken(code, password) {
  return sha256Base64Url('access-token:' + code + ':' + password);
}

function accessCookie(request, name, token) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${name}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secure}`;
}

/** 验证成功后的同源 303 跳转并刷新访问 Cookie，供首次验证与重复提交复用 */
async function accessVerifiedRedirect(request, url, cookieName, code, password) {
  const location = url.pathname + stripAccessSearch(url.search, password);
  const response = new Response(null, {
    status: 303,
    headers: { Location: location, 'Cache-Control': 'no-store' },
  });
  response.headers.append('Set-Cookie', accessCookie(request, cookieName, await accessToken(code, password)));
  return response;
}

/** 识别访问密码页表单（使用 clone 读取，避免消费后续普通 POST 代理需要的原始请求体） */
async function isAccessVerifyForm(request) {
  try {
    const form = await request.clone().formData();
    return String(form.get('access_verify') || '') === '1';
  } catch {
    return false;
  }
}

/**
 * 访问密码校验：返回 null 表示放行；返回 Response 表示应直接输出验证页或跳转。
 * 支持 ?password= / ?pwd= 跳过输入页，也支持验证成功后 7 天 Cookie。
 */
async function handleAccessGate(request, env, url, rule, code) {
  const password = String(rule.accessPassword || '');
  if (!password) return null;

  const cookieName = await accessCookieName(code);
  const queryPasswords = url.searchParams.getAll('password').concat(url.searchParams.getAll('pwd'));
  if (queryPasswords.includes(password)) return null;
  const token = getCookie(request, cookieName);
  const verified = !!(token && token === await accessToken(code, password));
  const contentType = request.headers.get('Content-Type') || '';
  const formPost = request.method === 'POST' &&
    /application\/x-www-form-urlencoded|multipart\/form-data/i.test(contentType);

  if (verified) {
    // 已验证后重复提交访问验证表单（重复点击、后退重提）只回同源短链；
    // 否则会落入 link 类型的 POST 代理分支，把表单内容和访问密码原样转发给目标站
    if (formPost && await isAccessVerifyForm(request)) {
      return await accessVerifiedRedirect(request, url, cookieName, code, password);
    }
    return null;
  }

  const keys = ['access-ip:' + clientIp(request) + ':' + code, 'access-code:' + code];
  let lockedMs = await loginLockRemaining(env, keys);
  let wrong = false;

  // 已进入冷却期时不再校验表单密码，避免继续被用来试错
  if (lockedMs <= 0) {
    // 错误的查询参数同样计入失败次数，避免绕过表单直接暴力尝试
    wrong = queryPasswords.length > 0;
    if (formPost) {
      let submitted = '';
      try {
        const form = await request.formData();
        submitted = String(form.get('access_password') || '');
      } catch {
        submitted = '';
      }
      if (submitted === password) {
        await clearLoginFailures(env, keys);
        return await accessVerifiedRedirect(request, url, cookieName, code, password);
      }
      wrong = true;
    }
    if (wrong) {
      await registerLoginFailure(env, keys);
      lockedMs = await loginLockRemaining(env, keys);
    }
  }

  if (!wrong && !formPost && (isWebSocketUpgrade(request) ||
      (request.method !== 'GET' && request.method !== 'HEAD'))) {
    const message = lockedMs > 0
      ? '访问密码错误次数过多，请稍后重试'
      : '该短链需要访问密码，请携带 ?password= 参数或先通过浏览器验证';
    return textResponse(message, lockedMs > 0 ? 429 : 401);
  }

  let error = '';
  let status = 401;
  if (lockedMs > 0) {
    error = '访问密码错误次数过多，请 ' + Math.max(1, Math.ceil(lockedMs / 60000)) + ' 分钟后再试';
    status = 429;
  } else if (wrong) {
    error = '访问密码不正确';
  }
  const settings = await getSiteSettings(env);
  return withSecurePageHeaders(htmlResponse(renderAccess({
    siteName: settings.siteName,
    error,
    action: url.pathname + stripAccessSearch(url.search, password),
  }), status), ACCESS_PAGE_HEADERS);
}

/** 分享页的完整 OG/Twitter 元数据，图片固定用兼容性更好的 JPEG */
async function shortSocialTags(env, origin, code, titlePrefix, settings) {
  const site = settings || await getSiteSettings(env);
  return socialMeta({
    title: `${titlePrefix} - ${code}`,
    description: `通过${site.siteName}生成的${titlePrefix}，点击查看完整内容。`,
    url: `${origin}/${encodeURIComponent(code)}`,
    siteName: site.siteName,
    origin,
    imageAlt: `${site.siteName} - ${titlePrefix}`,
  });
}

/** POST/PUT 等非 GET 请求透明转发到目标地址，保持原请求方法 */
async function proxyRequest(request, targetUrl, originHost) {
  let target;
  try {
    target = new URL(targetUrl);
  } catch {
    return textResponse('目标地址无效', 400);
  }
  if (!/^https?:$/.test(target.protocol)) return textResponse('目标地址协议无效', 400);
  const normalizeHost = (value) => String(value || '').toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.$/, '');
  if (normalizeHost(target.hostname) === normalizeHost(originHost)) {
    return textResponse('禁止代理到自身', 400);
  }
  if (isPrivateHost(target.hostname)) return textResponse('禁止代理到内网地址', 403);
  const headers = new Headers();
  const contentType = request.headers.get('Content-Type');
  if (contentType) headers.set('Content-Type', contentType);
  const authorization = request.headers.get('Authorization');
  if (authorization) headers.set('Authorization', authorization);
  headers.set('Accept', request.headers.get('Accept') || '*/*');
  headers.set('User-Agent', request.headers.get('User-Agent') || 'Mozilla/5.0 (CF-Worker/1.0)');

  const body = ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer();
  let timer;
  const controller = new AbortController();
  timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(target.toString(), {
      method: request.method,
      headers,
      body,
      redirect: 'follow',
      signal: controller.signal,
    });
    const responseHeaders = new Headers(response.headers);
    // 不把目标站点的 Set-Cookie 透传到本站域名，避免覆盖本站 Cookie
    responseHeaders.delete('set-cookie');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    return textResponse('转发请求失败：' + (error?.message || '未知错误'), 502);
  } finally {
    clearTimeout(timer);
  }
}

async function handleShort(request, env, ctx, url) {
  const rawPath = url.pathname.slice(1);
  let decoded;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return textResponse('无效的请求路径', 400);
  }

  let code = decoded;
  let extra = '';
  const slashIndex = decoded.indexOf('/');
  if (slashIndex !== -1) {
    extra = decoded.slice(slashIndex + 1);
    code = decoded.slice(0, slashIndex);
  }
  if (!code) return jsonResponse({ error: '空页面！' }, 400);

  let rule = await getRule(env, code);
  if (!rule) return redirectResponse('/', 302);

  let expiration = normalizeExpiration(rule.expiration);
  if (expiration && expiration <= bjDateTime()) {
    // 只删除读取到的那个版本，避免并发更新后误删新内容
    const removed = await deleteRuleIfVersion(env, code, rule.version);
    if ((removed.meta?.changes || 0) > 0) return textResponse('链接已过期');
    // 版本已变化：重新读取，避免把刚更新为有效的新规则误报为过期
    rule = await getRule(env, code);
    if (!rule) return redirectResponse('/', 302);
    expiration = normalizeExpiration(rule.expiration);
    if (expiration && expiration <= bjDateTime()) {
      await deleteRuleIfVersion(env, code, rule.version);
      return textResponse('链接已过期');
    }
  }

  const gate = await handleAccessGate(request, env, url, rule, code);
  if (gate) return gate;

  const burn = String(rule.burnAfterReading) === 'true';
  // 阅后即焚用条件删除原子抢占：并发访问只有一个请求能拿到内容
  if (burn) {
    const claimed = await deleteRuleIfVersion(env, code, rule.version);
    if ((claimed.meta?.changes || 0) === 0) return textResponse('链接已失效', 404);
  }
  // 访问密码验证通过后，转发目标时去掉本站的 password 参数
  const forwardSearch = rule.accessPassword ? stripAccessSearch(url.search, rule.accessPassword) : url.search;
  const countVisit = () => ctx.waitUntil(bumpVisit(env).catch(() => {}));

  const type = rule.type;

  if (type === 'link') {
    let target = buildShortTarget(rule, extra, forwardSearch);
    if (isWebSocketUpgrade(request)) {
      target = websocketTarget(target);
      countVisit();
      return redirectResponse(target, 302);
    }
    if (request.method === 'GET' || request.method === 'HEAD') {
      countVisit();
      return redirectResponse(target, 302);
    }
    // 非 GET 请求要等转发结果，只有目标请求成功时才计入访问统计
    const proxied = await proxyRequest(request, target, url.hostname);
    if (proxied.status < 400) countVisit();
    return proxied;
  }

  if (type === 'html') {
    if (isWebSocketUpgrade(request)) {
      // WebSocket 请求沿用与普通跳转一致的子路径和查询参数拼接规则
      countVisit();
      return redirectResponse(websocketTarget(buildShortTarget(rule, extra, forwardSearch)), 302);
    }
    const tags = await shortSocialTags(env, url.origin, code, '分享内容');
    countVisit();
    return htmlResponse(insertOgTags(rule.longUrl, tags), 200, { 'Content-Security-Policy': USER_HTML_CSP });
  }

  if (type === 'page') {
    const settings = await getSiteSettings(env);
    const tags = await shortSocialTags(env, url.origin, code, '分享页面', settings);
    let page = pageTemplate(settings.siteName);
    page = insertOgTags(page, tags);
    page = page.replace(/\{长内容\}/g, () => escapeHtml(rule.longUrl));
    countVisit();
    return htmlResponse(page, 200, { 'Content-Security-Policy': USER_HTML_CSP });
  }

  if (type === 'iframe') {
    let target = buildShortTarget(rule, extra, forwardSearch);
    if (isWebSocketUpgrade(request)) {
      countVisit();
      return redirectResponse(websocketTarget(target), 302);
    }
    const userAgent = String(request.headers.get('User-Agent') || '');
    if (userAgent.includes('curl') || userAgent.includes('wget')) {
      countVisit();
      return redirectResponse(target, 302);
    }
    const settings = await getSiteSettings(env);
    let page = iframeTemplate(settings.siteName).replace(/\{套娃地址\}/g, () => escapeHtml(target));
    page = insertOgTags(page, await shortSocialTags(env, url.origin, code, '嵌套页面', settings));
    countVisit();
    return htmlResponse(page);
  }

  if (type === 'text') {
    countVisit();
    return textResponse(rule.longUrl);
  }

  return textResponse('Forbidden', 403);
}

async function handleRoot(request, env, url) {
  const id = url.searchParams.get('id');
  const ipParam = url.searchParams.get('ip');

  if (ipParam) {
    const geo = await lookupIpGeo(ipParam);
    const wantsSvg = id === 'svg' || url.searchParams.get('format') === 'svg' ||
      String(request.headers.get('Accept') || '').includes('image/svg+xml');
    if (wantsSvg) {
      // 没有查到结果时不生成错误 SVG，避免图片端展示错误的归属地
      if (!geo) return textResponse('未查询到归属地信息', 404);
      // 同一地址可能按 Accept 返回文本或 SVG，禁止缓存避免内容类型串用
      return svgResponse(badgeSvg('IP', geo), 'no-store');
    }
    return textResponse(geo || '未查询到归属地信息');
  }
  if (id === 'ip') {
    const ip = clientIp(request);
    const geo = await lookupIpGeo(ip);
    return textResponse(geo ? `${ip} ${geo}` : `${ip} 未查询到归属地信息`);
  }
  if (id === 'svg') {
    const ip = clientIp(request);
    const geo = await lookupIpGeo(ip);
    // 与 /?ip=... 一样，查不到时不生成错误 SVG
    if (!geo) return textResponse('未查询到归属地信息', 404);
    return svgResponse(badgeSvg('IP', `${ip} ${geo}`, 96), 'no-cache');
  }
  if (id === 'ua') {
    const ua = request.headers.get('User-Agent') || '';
    const info = parseUA(ua);
    const deviceText = info.device
      ? info.device + (info.deviceType ? ` (${info.deviceType})` : '')
      : info.deviceType;
    const browserText = info.browser + (info.browserType ? ` (${info.browserType})` : '');
    const detail = [
      deviceText,
      info.os,
      browserText,
      info.engine ? info.engine : '',
      info.cpu ? `CPU ${info.cpu}` : '',
    ].filter(Boolean).join(' | ');
    return svgResponse(badgeSvg('UA', detail, 128), 'no-cache');
  }
  if (id) return textResponse('', 200);

  // 首页不再读取统计：每次打开都查 D1 会白白消耗免费额度，统计数据只保留在后台
  const settings = await getSiteSettings(env);
  return htmlResponse(renderHome({
    siteName: settings.siteName,
    email: settings.email,
    img: cssUrl(settings.img),
    origin: url.origin,
    showIpGeo: settings.showIpGeo,
    showBrowser: settings.showBrowser,
  }));
}

export default {
  async fetch(request, env, ctx) {
    const response = await (async () => {
      try {
      const url = new URL(request.url);
      const path = url.pathname;

      if (request.method === 'OPTIONS') return corsPreflight();

      // 图标和分享图已随 Worker 打包，不依赖 D1，也不要求用户自己准备文件
      const binaryName = BINARY_ROUTES[path];
      if (binaryName) {
        const asset = binaryAsset(binaryName);
        if (asset) {
          return new Response(asset.bytes, {
            headers: {
              'Content-Type': asset.type,
              'Cache-Control': 'public, max-age=86400',
              'X-Content-Type-Options': 'nosniff',
            },
          });
        }
      }
      if (path === '/favicon.svg') {
        return svgResponse(faviconSvg(), 'public, max-age=604800');
      }
      if (path === '/mask-icon.svg') {
        return svgResponse(maskIconSvg(), 'public, max-age=604800');
      }
      if (path === '/bg.svg') {
        return svgResponse(bgSvg(), 'public, max-age=604800');
      }
      if (path === '/og.svg') {
        return svgResponse(ogSvg(url.searchParams.get('t') || '简短分享'), 'public, max-age=3600');
      }
      if (path === '/browserconfig.xml') {
        return new Response(`<?xml version="1.0" encoding="utf-8"?>
<browserconfig><msapplication><tile><square150x150logo src="/mstile-150.png"/><TileColor>#0b1020</TileColor></tile></msapplication></browserconfig>`, {
          headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=86400',
          },
        });
      }
      if (path === '/robots.txt') {
        return textResponse('User-agent: *\nDisallow: /admin\nDisallow: /admin-auth\n');
      }
      if (path === '/healthz') {
        return textResponse('ok');
      }
      if (path === '/qr.svg') {
        const text = String(url.searchParams.get('text') || '').trim();
        if (!text || text.length > 1000) return textResponse('二维码内容无效', 400);
        try {
          const target = new URL(text);
          if (target.protocol !== 'http:' && target.protocol !== 'https:') throw new Error('unsupported protocol');
        } catch {
          return textResponse('二维码仅支持 http/https 地址', 400);
        }
        try {
          const response = svgResponse(qrSvg(text), 'public, max-age=3600');
          response.headers.set('Content-Disposition', 'inline; filename="short-url-qr.svg"');
          return response;
        } catch {
          return textResponse('二维码内容过长', 400);
        }
      }

      // MAC/OUI 查询不需要 D1，放在建表前，数据库异常时也能使用
      if (request.method === 'GET' && path === '/' && url.searchParams.has('mac')) {
        return textResponse(await lookupMacVendor(url.searchParams.get('mac')));
      }

      await ensureSchema(env);

      if (path === '/site.webmanifest') {
        const settings = await getSiteSettings(env);
        return new Response(JSON.stringify(buildManifest(settings.siteName)), {
          headers: {
            'Content-Type': 'application/manifest+json; charset=utf-8',
            'Cache-Control': 'public, max-age=300',
          },
        });
      }

      if (path === '/admin-auth') {
        return await handleAuth(request, env);
      }
      if (path === '/admin-logout') {
        return await handleLogout(request, env);
      }
      if (path === '/admin') {
        if (!adminEnabled(env)) return textResponse('管理后台未启用', 404);
        const session = await requireSession(request, env);
        if (!session) return redirectResponse('/admin-auth', 303);
        const settings = await getSiteSettings(env);
        return withSecurePageHeaders(htmlResponse(renderAdmin({ siteName: settings.siteName })));
      }
      if (path.startsWith('/admin/api/')) {
        if (!adminEnabled(env)) return jsonResponse({ error: '管理后台未启用' }, 404);
        const session = await requireSession(request, env);
        if (!session) return jsonResponse({ error: '登录已过期，请重新登录' }, 401);
        return await handleAdminApi(request, env, session, url);
      }

      if (path === '/api') {
        return await handlePublicApi(request, env, url);
      }

      if (path === '/') {
        return await handleRoot(request, env, url);
      }

      return await handleShort(request, env, ctx, url);
      } catch (error) {
        console.error('worker error:', error);
        return jsonResponse({ error: '服务器内部错误' }, 500);
      }
    })();
    return withCors(response);
  },
};
