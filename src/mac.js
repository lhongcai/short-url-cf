// MAC/OUI 厂商查询：只查厂商名，地址和国家不参与查询。
// 查询结果复用在线翻译源；四个源共享 4 秒总超时，失败时返回英文原名。
import { ouiVendors } from './ouiVendors.js';

const MAC_HEX_LENGTH = /^[0-9A-F]{6,12}$/;
// 每个翻译源独立等待最多 4 秒；前一个失败或超时后继续尝试下一个
const TRANSLATE_TIMEOUT_MS = 4000;
const translationCache = new Map();
const translationCacheLimit = 500;

/** 统一去掉常见分隔符，支持前缀 OUI 和完整 MAC */
function normalizeMac(input) {
  const raw = String(input ?? '').trim();
  if (!raw) return '';
  return raw.replace(/[:\-|.\s：－｜_]/g, '').toUpperCase();
}

function cleanTranslation(value) {
  return String(value ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchWithTimeout(url, timeout, format) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(1, timeout));
  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      },
      cf: { cacheTtl: 0 },
    });
    if (!response.ok) return null;
    // 在同一个超时窗口内读完响应体，避免只等完响应头后 body 继续挂起
    return format === 'json' ? await response.json() : await response.text();
  } finally {
    clearTimeout(timer);
  }
}

async function translateByGoogle(msg, timeout) {
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q='
    + encodeURIComponent(msg);
  const data = await fetchWithTimeout(url, timeout, 'json');
  const parts = data && data[0];
  if (!Array.isArray(parts)) return '';
  return parts.map((part) => (Array.isArray(part) ? part[0] : '')).join('');
}

async function translateByLolimi(msg, timeout) {
  const url = 'https://api.lolimi.cn/API/qqfy/api.php?msg=' + encodeURIComponent(msg);
  const text = await fetchWithTimeout(url, timeout, 'text');
  const match = String(text || '').match(/翻译内容[：:]\s*([\s\S]*)/);
  return match ? cleanTranslation(match[1]) : '';
}

async function translateByFindmyip(msg, timeout) {
  const url = 'https://findmyip.net/api/translate.php?text=' + encodeURIComponent(msg);
  const data = await fetchWithTimeout(url, timeout, 'json');
  return data && Number(data.code) === 200 && data.data ? cleanTranslation(data.data.translate_result) : '';
}

async function translateBySuyanw(msg, timeout) {
  const url = 'https://api.suyanw.cn/api/fanyi2.php?msg=' + encodeURIComponent(msg);
  const text = await fetchWithTimeout(url, timeout, 'text');
  const match = String(text || '').match(/结果[：:]\s*([\s\S]*)/);
  return match ? cleanTranslation(match[1]) : '';
}

const translationSources = [
  translateByGoogle,
  translateByLolimi,
  translateByFindmyip,
  translateBySuyanw,
];

/** 在线翻译厂商名；每个翻译源独立最多等 4 秒 */
async function translateVendor(vendor) {
  for (const source of translationSources) {
    try {
      const translated = cleanTranslation(await source(vendor, TRANSLATE_TIMEOUT_MS));
      // 有些源会把英文原名原样返回，这种情况继续尝试下一个源
      if (translated && translated !== vendor) return translated;
    } catch {
      // 单个翻译源失败时继续尝试下一个
    }
  }
  return vendor;
}

/** 返回可直接输出的纯文本；未匹配时返回固定提示 */
export async function lookupMacVendor(input) {
  const normalized = normalizeMac(input);
  if (!normalized) return 'MAC 地址不能为空';
  if (!MAC_HEX_LENGTH.test(normalized)) {
    return 'MAC 地址格式不正确（6~12 位十六进制）';
  }

  const oui = normalized.slice(0, 6);
  const vendor = Object.prototype.hasOwnProperty.call(ouiVendors, oui) ? ouiVendors[oui] : '';
  if (!vendor) return '未查询到厂商信息';

  if (translationCache.has(vendor)) return translationCache.get(vendor);
  const translated = await translateVendor(vendor);
  if (translated && translated !== vendor) {
    if (translationCache.size >= translationCacheLimit) {
      const oldest = translationCache.keys().next().value;
      if (oldest) translationCache.delete(oldest);
    }
    translationCache.set(vendor, translated);
  }
  return translated || vendor;
}
