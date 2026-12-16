// 认证层：D1 账号 + PBKDF2-SHA256 加盐哈希 + 服务端会话（可撤销、可全端退出）
// 相比原 Go 版的环境变量明文比对 / 固定 cookie，这里：
// 1. 密码只存哈希，数据库泄露也无法直接登录；
// 2. 会话是服务端记录，注销或改密立即可失效；
// 3. 登录按 IP 与用户名双维度限流，失败写审计日志；
// 4. 变更类请求校验同源 + 自定义头，配合 SameSite=Strict 防 CSRF。
import { clientIp, isSameOriginRequest } from './utils.js';
import {
  clearLoginAttempts,
  createSession,
  deleteSession,
  getAdminUser,
  getLoginAttempt,
  getSession,
  pruneExpiredSessions,
  recordLoginFailure,
  touchSession,
} from './db.js';

export const SESSION_COOKIE = 'short_admin_session';
export const MAX_ATTEMPTS = 5;
export const LOCK_MS = 15 * 60 * 1000;

const encoder = new TextEncoder();

function base64UrlEncode(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(text) {
  const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function timingSafeEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export function sessionTtlMs(env) {
  const hours = Number.parseInt(env.SESSION_TTL_HOURS, 10);
  const value = Number.isFinite(hours) && hours > 0 ? hours : 12; // 默认 12  小时
  return Math.min(24 * 30, value) * 3600 * 1000;
}

export function sessionBindsIp(env) {
  return String(env.SESSION_BIND_IP || 'true').toLowerCase() !== 'false';
}

export function pbkdf2Iterations(env) {
  const value = Number.parseInt(env.PBKDF2_ITERATIONS, 10);
  if (!Number.isFinite(value)) return 100000;
  return Math.min(600000, Math.max(10000, value));
}

export async function derivePasswordHash(password, saltBase64, iterations) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(String(password)),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: base64UrlDecode(saltBase64), iterations, hash: 'SHA-256' },
    keyMaterial,
    256,
  );
  return base64UrlEncode(new Uint8Array(bits));
}

export async function hashNewPassword(env, password) {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const salt = base64UrlEncode(saltBytes);
  const iterations = pbkdf2Iterations(env);
  return { passwordHash: await derivePasswordHash(password, salt, iterations), salt, iterations };
}

export async function verifyPassword(env, user, password) {
  if (!user) {
    // 账号不存在时也执行一次哈希，避免通过响应时间枚举用户名
    await derivePasswordHash(password, 'AAAAAAAAAAAAAAAAAAAAAA', pbkdf2Iterations(env));
    return false;
  }
  // 即使数据库被写入异常值，也把迭代次数限制在可控范围，避免 DoS
  const iterations = Math.min(600000, Math.max(10000, Number(user.iterations) || 100000));
  try {
    const actual = await derivePasswordHash(password, user.salt, iterations);
    return timingSafeEqual(base64UrlDecode(actual), base64UrlDecode(user.password_hash));
  } catch {
    // 哈希或盐被损坏时按验证失败处理，而不是把登录接口打成 500
    return false;
  }
}

export function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

export async function sha256Base64Url(text) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(text));
  return base64UrlEncode(new Uint8Array(digest));
}

export function loginAttemptKeys(ip, username) {
  return [`ip:${ip}`, `user:${String(username || '').toLowerCase()}`];
}

/** 返回 null 表示未锁定，否则返回剩余毫秒数 */
export async function loginLockRemaining(env, keys) {
  let remaining = 0;
  for (const key of keys) {
    const row = await getLoginAttempt(env, key);
    if (row?.locked_until > Date.now()) {
      remaining = Math.max(remaining, row.locked_until - Date.now());
    }
  }
  return remaining;
}

export async function registerLoginFailure(env, keys) {
  for (const key of keys) {
    await recordLoginFailure(env, key, LOCK_MS, MAX_ATTEMPTS);
  }
}

export async function clearLoginFailures(env, keys) {
  await clearLoginAttempts(env, keys);
}

export async function issueSession(env, username, request) {
  const token = randomToken();
  const tokenHash = await sha256Base64Url(token);
  const now = Date.now();
  await createSession(env, {
    tokenHash,
    username,
    ip: clientIp(request),
    createdAt: now,
    expiresAt: now + sessionTtlMs(env),
  });
  return { token, tokenHash };
}

export function getCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) {
      try {
        return decodeURIComponent(part.slice(index + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

function secureAttr(request) {
  return new URL(request.url).protocol === 'https:' ? '; Secure' : '';
}

export function sessionCookie(request, env, token) {
  const maxAge = Math.floor(sessionTtlMs(env) / 1000);
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secureAttr(request)}`;
}

export function clearSessionCookie(request) {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secureAttr(request)}`;
}

/** 校验会话；过期或 IP 不符自动清理，正常会话按分钟节流更新活跃时间与数据库过期时间 */
export async function verifySession(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = await sha256Base64Url(token);
  const row = await getSession(env, tokenHash);
  if (!row) return null;
  const now = Date.now();
  if (!(row.expires_at > now)) {
    // 过期清理只是收尾工作；D1 写失败也按未登录处理，避免旧 Cookie 把 /admin 打成 500
    try {
      await deleteSession(env, tokenHash);
    } catch (error) {
      console.warn('清理过期会话失败，按未登录处理:', error);
    }
    return null;
  }
  if (sessionBindsIp(env) && row.ip && row.ip !== clientIp(request)) {
    return null;
  }
  if (now - (row.last_seen_at || 0) > 60 * 1000) {
    const expiresAt = now + sessionTtlMs(env);
    // 活跃时间是节流续期，写失败时保留已有有效会话，不因一次 D1 抖动返回 500
    try {
      await touchSession(env, tokenHash, now, expiresAt);
      row.expires_at = expiresAt;
    } catch (error) {
      console.warn('刷新会话活跃时间失败，本次会话继续有效:', error);
    }
  }
  return { username: row.username, tokenHash, expiresAt: row.expires_at };
}

export async function revokeSession(env, session) {
  if (session?.tokenHash) await deleteSession(env, session.tokenHash);
}

export async function findUser(env, username) {
  return getAdminUser(env, String(username || '').trim());
}

/** 变更类请求：要求自定义头，并在浏览器提供 Origin 时保证同源 */
export function isSameOriginMutation(request) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) return true;
  if (request.headers.get('X-Requested-With') !== 'fetch') return false;
  return isSameOriginRequest(request);
}

/** 后台与登录页统一的安全响应头；内联样式/脚本因此需要放行 */
const SECURE_PAGE_CSP =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'";

export const SECURE_PAGE_HEADERS = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
  'Content-Security-Policy': SECURE_PAGE_CSP + "; form-action 'self'",
};

/**
 * 访问密码页专用响应头：不包含 form-action。
 * 验证成功后表单会 303 回同源短链，再由同源 GET 302 跳转到用户配置的外链；
 * 浏览器对 form-action 是否拦截表单提交后的跨域重定向实现不一致（Chrome/Edge 会拦截，
 * 导致第一次点击被静默中止、必须再点一次），因此访问密码页不能下发 form-action。
 * 该页所有动态内容均已转义且未引入用户 HTML，同时内联脚本已放行，form-action 在此不增加实际防护。
 */
export const ACCESS_PAGE_HEADERS = {
  ...SECURE_PAGE_HEADERS,
  'Content-Security-Policy': SECURE_PAGE_CSP,
};

export function withSessionCookie(response, request, env, token) {
  const copy = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
  copy.headers.append('Set-Cookie', sessionCookie(request, env, token));
  return copy;
}

export function withClearedSession(response, request) {
  const copy = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
  copy.headers.append('Set-Cookie', clearSessionCookie(request));
  return copy;
}

// 会话清理不需要精确到每次请求，登录/鉴权时顺便清掉过期数据即可
export async function maybePruneSessions(env) {
  if (Math.random() < 0.05) {
    await pruneExpiredSessions(env);
  }
}
