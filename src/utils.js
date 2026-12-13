// 通用工具：北京时间、转义、客户端信息、SVG 资源
// 说明：Worker 运行在 UTC，所有面向用户的时间统一按北京时间（UTC+8）生成字符串。
import { UAParser } from './vendor/ua-parser-js.js';
import { makeBadge } from './vendor/badge-maker/index.js';

export const BJ_OFFSET = 8 * 3600 * 1000;

/** 北京时间日期，格式 YYYY-MM-DD */
export function bjDate(date = new Date()) {
  return new Date(date.getTime() + BJ_OFFSET).toISOString().slice(0, 10);
}

/** 北京时间日期时间，格式 YYYY-MM-DD HH:mm:ss */
export function bjDateTime(date = new Date()) {
  return new Date(date.getTime() + BJ_OFFSET)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');
}

/** 在当前时间上增加分钟数，返回北京时间字符串 */
export function addMinutes(minutes, base = Date.now()) {
  return bjDateTime(new Date(base + minutes * 60 * 1000));
}

/**
 * 兼容历史数据里的 RFC3339（带 T）格式，统一成可字符串比较的
 * YYYY-MM-DD HH:mm:ss。非法内容返回空串。
 */
export function normalizeExpiration(value) {
  if (!value) return '';
  let text = String(value).trim();
  if (!text || text === 'null') return '';
  text = text.replace('T', ' ');
  if (text.length > 19) text = text.slice(0, 19);
  return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(text) ? text : '';
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));
}

export function escapeXml(value) {
  return String(value ?? '').replace(/[<>&"']/g, (ch) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    '"': '&quot;',
    "'": '&apos;',
  }[ch]));
}

/** 把后台可配置的图片地址安全地放进 CSS url() */
export function cssUrl(value) {
  const url = String(value ?? '').trim();
  if (!url || url.length > 2000) return '/bg.svg';
  // 只接受 http(s)、站内绝对路径、data:image，避免 </style> 之类突破样式块
  if (!/^(https?:\/\/|\/|data:image\/)/i.test(url)) return '/bg.svg';
  // 去掉换行/控制字符与尖括号，转义可能截断 CSS 的符号
  const cleaned = url
    .replace(/[\r\n\t<>]+/g, '')
    .replace(/[\\'"]/g, (ch) => '\\' + ch);
  return cleaned || '/bg.svg';
}

export function clientIp(request) {
  const cfIp = String(request.headers.get('CF-Connecting-IP') || '').trim();
  // Cloudflare 的 CF-Connecting-IP 是权威来源，不能在它存在时改用可伪造的代理头，
  // 否则登录限流和会话 IP 绑定都能被绕开。它本身是 IPv6 时会原样保留。
  if (isValidIp(cfIp)) return cfIp;
  // 没有 Cloudflare 头时（自建反代）才读取转发链。第一项是原始客户端，
  // 不能为了找 IPv6 跳到后面，否则会把代理地址记成用户地址。
  const forwarded = String(request.headers.get('X-Forwarded-For') || '')
    .split(',')
    .map((value) => value.trim())
    .find((value) => value && isValidIp(value));
  if (forwarded) return forwarded;
  const realIp = String(request.headers.get('X-Real-IP') || '').trim();
  return isValidIp(realIp) ? realIp : '0.0.0.0';
}

export function isWebSocketUpgrade(request) {
  return String(request.headers.get('Upgrade') || '').toLowerCase() === 'websocket';
}

/**
 * 提取用于比较的主机名：去端口、去 IPv6 方括号、去结尾的点。
 * 代理或自定义域名下 request.url 的 host 可能和浏览器 Origin 不完全一致，
 * 所以同时参考 Host 与 X-Forwarded-Host。
 */
function normalizedHost(value) {
  let text = String(value || '').trim().toLowerCase();
  if (!text) return '';
  if (text.includes(',')) text = text.split(',')[0].trim();
  try {
    if (text.includes('://')) text = new URL(text).host;
  } catch {
    return '';
  }
  text = text.replace(/:\d+$/, '');
  if (text.startsWith('[') && text.endsWith(']')) text = text.slice(1, -1);
  return text.replace(/\.$/, '');
}

/**
 * 判断请求是否来自站内。
 * - 没有 Origin 的旧浏览器/非浏览器请求放行
 * - Origin: null 直接拒绝（沙箱 iframe 等）
 * - 浏览器明确标记 same-origin 时放行，避免反代改写 Host 后误伤
 */
export function isSameOriginRequest(request) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  const fetchSite = String(request.headers.get('Sec-Fetch-Site') || '').toLowerCase();
  // 沙箱 iframe / 预览环境可能给出 null，只有浏览器明确说 same-origin 才放行
  if (origin === 'null') return fetchSite === 'same-origin';
  let originHost = '';
  try {
    originHost = normalizedHost(new URL(origin).host);
  } catch {
    return false;
  }
  if (!originHost) return false;
  const requestUrl = new URL(request.url);
  const allowed = new Set([
    normalizedHost(requestUrl.host),
    normalizedHost(request.headers.get('Host')),
    normalizedHost(request.headers.get('X-Forwarded-Host')),
  ].filter(Boolean));
  if (allowed.has(originHost)) return true;
  // 部分浏览器/隐私设置会省略 Sec-Fetch-Site，Referer 仍能说明页面来源
  const referer = request.headers.get('Referer');
  if (referer) {
    try {
      if (allowed.has(normalizedHost(new URL(referer).host))) return true;
    } catch {
      // Referer 非法时继续走浏览器的 same-origin 标记
    }
  }
  return fetchSite === 'same-origin';
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': '*',
  'Access-Control-Allow-Headers': '*',
};

/** 所有响应统一补上跨域头，包括 HTML、图片、跳转和代理响应 */
export function withCors(response) {
  try {
    // 大多数 Worker 响应头可直接修改，保留原始 body 和 Set-Cookie 等响应信息
    response.headers.set('Access-Control-Allow-Origin', '*');
    response.headers.set('Access-Control-Allow-Methods', '*');
    response.headers.set('Access-Control-Allow-Headers', '*');
    return response;
  } catch {
    // 少数不可变响应头走复制分支
    const headers = new Headers(response.headers);
    headers.set('Access-Control-Allow-Origin', '*');
    headers.set('Access-Control-Allow-Methods', '*');
    headers.set('Access-Control-Allow-Headers', '*');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
}

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

export function textResponse(text, status = 200, extraHeaders = {}) {
  return new Response(String(text ?? ''), {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

export function htmlResponse(html, status = 200, extraHeaders = {}) {
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      ...extraHeaders,
    },
  });
}

export function svgResponse(svg, cacheControl = 'public, max-age=86400') {
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export function redirectResponse(location, status = 302) {
  // 头值里不允许 CR/LF，顺手去掉，避免目标地址污染响应头
  const safeLocation = String(location ?? '').replace(/[\r\n]/g, '');
  return new Response(null, {
    status,
    headers: {
      Location: safeLocation,
      'Cache-Control': 'no-store',
      // 短链可能携带访问密码参数，跳转时不要把原 URL 作为 Referer 泄露给目标站
      'Referrer-Policy': 'no-referrer',
    },
  });
}

export function corsPreflight() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export function truncate(value, max) {
  const text = String(value ?? '');
  return text.length > max ? text.slice(0, max - 1) + '…' : text;
}

/** 地理字段统一用 - 连接：内部连续空白也折叠成一个 - */
function geoPart(value) {
  return String(value ?? '').trim().replace(/\s+/g, '-');
}

/** 运营商、场景标签只折叠空白，不把正常词间空格替换成 - */
function geoLabel(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function joinRegion(parts) {
  const result = [];
  for (const part of parts.map(geoPart)) {
    if (part && part !== result[result.length - 1]) result.push(part);
  }
  return result.join('-');
}

const IPV4_RE = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const IPV6_RE = /^[0-9a-fA-F:]{2,45}$/;

export function isValidIp(ip) {
  const text = String(ip || '').trim();
  if (!text) return false;
  if (IPV4_RE.test(text)) return true;
  return text.includes(':') && IPV6_RE.test(text) && (text.match(/:/g) || []).length >= 2;
}

const IP_GEO_UA = 'Mozilla/5.0 (Windows NT 6.1; Win64; x64; rv:109.0) Gecko/20100101 Firefox/115.0';
const IP_GEO_ACCEPT = 'application/json, text/plain, */*';
const IP_GEO_TIMEOUT = 5000;
const IP_GEO_TOTAL_TIMEOUT = 12000;

function parseBaiduGeo(payload) {
  if (!payload || Number(payload.code) !== 200 || !payload.data) return '';
  const data = payload.data;
  const region = joinRegion([data.country, data.province, data.city]);
  const isp = geoLabel(data.isp);
  const scene = geoLabel(data.scene);
  // 2026-12-13 实测：示意 IP 请求可返回业务标签；接口也可能返回未知，
  // 此时没有有效标签，不拼进结果，避免出现“运营商 未知”。
  const tag = scene && !/^(未知|unknown|n\/a|null)$/i.test(scene) ? scene : '';
  const network = [isp, tag].filter(Boolean).join(' ');
  return [region, network].filter(Boolean).join(' ');
}

/** ipdatacloud：国家-省-市 运营商，区县不参与拼接 */
function parseIpDataCloudGeo(payload) {
  if (!payload || Number(payload.code) !== 200 || !payload.data) return '';
  const data = payload.data;
  const region = joinRegion([data.country, data.province, data.city]);
  const isp = geoLabel(data.isp);
  return [region, isp].filter(Boolean).join(' ');
}

/** ip258：国家-省-市-区，接口没有运营商字段 */
function parseIp258Geo(payload) {
  if (!payload || Number(payload.code) !== 200 || !payload.data) return '';
  const data = payload.data;
  // IPv4 返回 prov/area，IPv6 返回 province/district，两种字段都要兼容
  const region = joinRegion([
    data.country,
    data.province || data.prov,
    data.city,
    data.district || data.area,
  ]);
  return region;
}

const IP_GEO_PROVIDERS = [
  {
    url: (ip) => `https://qifu.baidu.com/api/v1/ip-portrait/brief-info?ip=${encodeURIComponent(ip)}`,
    headers: { 'User-Agent': IP_GEO_UA, Accept: IP_GEO_ACCEPT, Referer: 'https://qifu.baidu.com' },
    parse: parseBaiduGeo,
  },
  {
    url: (ip) => `https://app.ipdatacloud.com/v2/mcp_query?source=githup&ip=${encodeURIComponent(ip)}`,
    headers: { 'User-Agent': IP_GEO_UA, Accept: IP_GEO_ACCEPT, Referer: 'https://app.ipdatacloud.com' },
    parse: parseIpDataCloudGeo,
  },
  {
    url: (ip) => `https://ip258.cn/api/ip_api.php?ip=${encodeURIComponent(ip)}`,
    // 2026-12-13 实测：ip258 缺少 Referer / 浏览器 UA 时会返回 403
    headers: { 'User-Agent': IP_GEO_UA, Accept: IP_GEO_ACCEPT, Referer: 'https://ip258.cn' },
    parse: parseIp258Geo,
  },
];

/**
 * 查询任意 IP 的归属地，供后台按需调用。
 * 按顺序尝试百度企服、ipdatacloud、ip258，单个接口为空或失败就换下一个。
 * 返回格式：示例国-示例省-示例市 示例运营商 示例标签
 */
export async function lookupIpGeo(ip) {
  if (!isValidIp(ip)) return '';
  const deadline = Date.now() + IP_GEO_TOTAL_TIMEOUT;
  for (const provider of IP_GEO_PROVIDERS) {
    const remaining = deadline - Date.now();
    if (remaining < 200) break;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(IP_GEO_TIMEOUT, remaining));
    try {
      const res = await fetch(provider.url(ip), {
        signal: controller.signal,
        headers: provider.headers,
      });
      if (!res.ok) continue;
      const payload = await res.json();
      const text = provider.parse(payload);
      if (text) return text;
    } catch {
      // 当前接口超时或返回异常，继续尝试下一个
    } finally {
      // 无论成功失败都清掉定时器和连接，避免请求堆积占用 CPU
      clearTimeout(timer);
      controller.abort();
    }
  }
  return '';
}

/** ua-parser-js 的字段可能返回 undefined / "?"，统一转成可拼接的文本 */
function uaField(value) {
  const text = String(value ?? '').trim();
  return text && text !== '?' ? text : '';
}

/**
 * 用户代理解析，使用内置的 ua-parser-js 2.x 识别系统、浏览器和设备。
 * 返回格式：{ os, browser, browserType, device, deviceType, engine, cpu }，由调用方按需拼接。
 */
export function parseUA(userAgent) {
  const ua = String(userAgent || '');
  let result = {};
  try {
    result = new UAParser(ua).getResult() || {};
  } catch {
    // 极端 UA 导致解析库异常时保持未知，不影响徽章接口
  }
  const osName = uaField(result.os?.name);
  const osVersion = uaField(result.os?.version);
  const browserName = uaField(result.browser?.name);
  const browserVersion = uaField(result.browser?.version);
  const browserType = uaField(result.browser?.type);
  const deviceVendor = uaField(result.device?.vendor);
  const deviceModel = uaField(result.device?.model);
  const deviceType = uaField(result.device?.type)
    || ['console', 'mobile', 'smarttv', 'tablet', 'wearable', 'embedded']
      .find((key) => result.device?.[key])
    || '';
  const engine = [uaField(result.engine?.name), uaField(result.engine?.version)]
    .filter(Boolean)
    .join(' ');
  const cpu = uaField(result.cpu?.architecture);
  const os = [osName, osVersion].filter(Boolean).join(' ') || '未知操作系统';
  const browser = [browserName, browserVersion].filter(Boolean).join(' ') || '未知浏览器';
  const device = [deviceVendor, deviceModel].filter(Boolean).join(' ');
  return { os, browser, browserType, device, deviceType, engine, cpu };
}

/** 生成 shields 风格的扁平徽章：使用 badge-maker 的 SVG 布局核心 */
export function badgeSvg(left, right, maxRight = 72) {
  const normalize = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
  const leftText = truncate(normalize(left), 40);
  const rightText = truncate(normalize(right), maxRight);
  try {
    return makeBadge({
      label: leftText,
      message: rightText,
      labelColor: '#515151',
      color: '#95c10d',
      style: 'flat',
    });
  } catch {
    // 极端输入不应让徽章接口返回 500，退化为固定占位内容
    return makeBadge({
      label: 'badge',
      message: 'error',
      labelColor: '#515151',
      color: '#95c10d',
      style: 'flat',
    });
  }
}
