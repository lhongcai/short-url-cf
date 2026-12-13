// 站点内置的矢量资源：无人值守的可视背景、favicon、分享卡片
// 全部本地生成，不依赖任何外部 CDN，避免国内访问不稳定。

import { escapeXml, truncate } from './utils.js';
import {
  FAVICON_ICO_B64,
  FAVICON_16_PNG_B64,
  FAVICON_32_PNG_B64,
  ICON_192_PNG_B64,
  ICON_512_PNG_B64,
  APPLE_TOUCH_180_PNG_B64,
  MSTILE_150_PNG_B64,
  OG_JPG_B64,
} from './generated-assets.js';

const BINARY_ASSETS = {
  'favicon.ico': { data: FAVICON_ICO_B64, type: 'image/x-icon' },
  'favicon-16.png': { data: FAVICON_16_PNG_B64, type: 'image/png' },
  'favicon-32.png': { data: FAVICON_32_PNG_B64, type: 'image/png' },
  'icon-192.png': { data: ICON_192_PNG_B64, type: 'image/png' },
  'icon-512.png': { data: ICON_512_PNG_B64, type: 'image/png' },
  'apple-touch-icon.png': { data: APPLE_TOUCH_180_PNG_B64, type: 'image/png' },
  'mstile-150.png': { data: MSTILE_150_PNG_B64, type: 'image/png' },
  'og.jpg': { data: OG_JPG_B64, type: 'image/jpeg' },
};

const binaryCache = new Map();

function base64ToBytes(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

/** 返回打包进 Worker 的二进制图标，按需解码并缓存 */
export function binaryAsset(name) {
  const entry = BINARY_ASSETS[name];
  if (!entry) return null;
  if (!binaryCache.has(name)) binaryCache.set(name, base64ToBytes(entry.data));
  return { bytes: binaryCache.get(name), type: entry.type };
}

/** Safari 固定标签页用的单色链环图标 */
export function maskIconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <g fill="none" stroke="#000000" stroke-width="6" stroke-linecap="round">
    <circle cx="26" cy="38" r="10"/>
    <circle cx="38" cy="26" r="10"/>
  </g>
</svg>`;
}

/** PWA 清单，内容跟随后台配置的站点名称 */
export function buildManifest(siteName) {
  const name = String(siteName || '简短分享');
  return {
    id: '/',
    name,
    short_name: name.slice(0, 12),
    description: `${name}：长网址缩短、文本与页面分享`,
    lang: 'zh-CN',
    dir: 'ltr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#0b1020',
    theme_color: '#0b1020',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}

/** 首页艺术渐变背景（深色，适配原版白色文字） */
export function bgSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="base" x1="0" y1="0" x2=".9" y2="1">
      <stop offset="0" stop-color="#04070f"/>
      <stop offset=".42" stop-color="#081326"/>
      <stop offset=".72" stop-color="#0d1631"/>
      <stop offset="1" stop-color="#1a0f2b"/>
    </linearGradient>
    <linearGradient id="ribbon1" x1="0" y1="0" x2="1" y2=".35">
      <stop offset="0" stop-color="#2dd4bf" stop-opacity="0"/>
      <stop offset=".28" stop-color="#2dd4bf" stop-opacity=".85"/>
      <stop offset=".58" stop-color="#38bdf8" stop-opacity=".7"/>
      <stop offset=".84" stop-color="#818cf8" stop-opacity=".55"/>
      <stop offset="1" stop-color="#c084fc" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="ribbon2" x1="0" y1="0" x2="1" y2=".4">
      <stop offset="0" stop-color="#f472b6" stop-opacity="0"/>
      <stop offset=".35" stop-color="#fb7185" stop-opacity=".55"/>
      <stop offset=".68" stop-color="#c084fc" stop-opacity=".45"/>
      <stop offset="1" stop-color="#60a5fa" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="teal" cx=".1" cy=".06" r=".62">
      <stop offset="0" stop-color="#14b8a6" stop-opacity=".5"/>
      <stop offset=".55" stop-color="#0f766e" stop-opacity=".14"/>
      <stop offset="1" stop-color="#0f766e" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="sky" cx=".76" cy=".18" r=".62">
      <stop offset="0" stop-color="#38bdf8" stop-opacity=".42"/>
      <stop offset=".55" stop-color="#0369a1" stop-opacity=".12"/>
      <stop offset="1" stop-color="#0369a1" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="rose" cx=".92" cy=".84" r=".66">
      <stop offset="0" stop-color="#e879f9" stop-opacity=".38"/>
      <stop offset=".55" stop-color="#be185d" stop-opacity=".12"/>
      <stop offset="1" stop-color="#be185d" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="warm" cx=".42" cy=".62" r=".5">
      <stop offset="0" stop-color="#fbbf24" stop-opacity=".2"/>
      <stop offset=".55" stop-color="#b45309" stop-opacity=".06"/>
      <stop offset="1" stop-color="#b45309" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vignette" cx=".5" cy=".44" r=".78">
      <stop offset=".48" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity=".58"/>
    </radialGradient>
    <filter id="soft" x="-35%" y="-35%" width="170%" height="170%">
      <feGaussianBlur stdDeviation="70"/>
    </filter>
    <filter id="ribbonBlur" x="-20%" y="-40%" width="140%" height="180%">
      <feGaussianBlur stdDeviation="26"/>
    </filter>
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
      <feComponentTransfer><feFuncA type="linear" slope=".045"/></feComponentTransfer>
    </filter>
  </defs>
  <rect width="1600" height="1000" fill="url(#base)"/>
  <ellipse cx="120" cy="40" rx="600" ry="420" fill="url(#teal)" filter="url(#soft)"/>
  <ellipse cx="1480" cy="200" rx="560" ry="400" fill="url(#sky)" filter="url(#soft)"/>
  <ellipse cx="1420" cy="940" rx="620" ry="380" fill="url(#rose)" filter="url(#soft)"/>
  <ellipse cx="640" cy="650" rx="500" ry="300" fill="url(#warm)" filter="url(#soft)"/>
  <g fill="none" stroke-linecap="round" filter="url(#ribbonBlur)">
    <path d="M-180 790C260 560 520 900 900 650S1440 360 1780 520" stroke="url(#ribbon1)" stroke-width="120" opacity=".55"/>
    <path d="M-160 260C300 120 640 420 980 260S1500 90 1760 220" stroke="url(#ribbon2)" stroke-width="84" opacity=".38"/>
  </g>
  <g fill="none" stroke="#ffffff" stroke-opacity=".05">
    <circle cx="1370" cy="760" r="220"/>
    <circle cx="1370" cy="760" r="360"/>
    <circle cx="1370" cy="760" r="500"/>
  </g>
  <g fill="#ffffff" opacity=".1">
    <circle cx="230" cy="640" r="2"/>
    <circle cx="310" cy="720" r="1.4"/>
    <circle cx="1280" cy="330" r="1.8"/>
    <circle cx="1180" cy="430" r="1.2"/>
    <circle cx="760" cy="180" r="1.5"/>
    <circle cx="980" cy="810" r="1.3"/>
  </g>
  <rect width="1600" height="1000" fill="url(#vignette)"/>
  <rect width="1600" height="1000" filter="url(#grain)" opacity=".65"/>
</svg>`;
}

/** 链环图标，与自动生成的 ICO/PNG 保持同一套视觉 */
export function faviconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fbbf24"/>
      <stop offset="1" stop-color="#f97316"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="14.5" fill="#0b1020"/>
  <g fill="none" stroke="url(#g)" stroke-width="5">
    <circle cx="26" cy="38" r="10"/>
    <circle cx="38" cy="26" r="10"/>
  </g>
</svg>`;
}

/** 分享卡片（og:image）。社交平台对 SVG 支持有限，但至少提供稳定可访问的图。 */
export function ogSvg(title) {
  const text = escapeXml(truncate(title || '简短分享', 42));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0b1020"/>
      <stop offset=".55" stop-color="#141d3a"/>
      <stop offset="1" stop-color="#241046"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fbbf24"/>
      <stop offset="1" stop-color="#a855f7"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="1080" cy="90" r="260" fill="#7c3aed" opacity=".28"/>
  <circle cx="130" cy="590" r="280" fill="#f59e0b" opacity=".22"/>
  <g fill="none" stroke="#fff" stroke-opacity=".08">
    <circle cx="980" cy="470" r="180"/>
    <circle cx="980" cy="470" r="260"/>
  </g>
  <g transform="translate(96 150)">
    <rect width="72" height="72" rx="16" fill="#0b1020"/>
    <g fill="none" stroke="url(#accent)" stroke-width="5.5">
      <circle cx="29" cy="43" r="11"/>
      <circle cx="43" cy="29" r="11"/>
    </g>
  </g>
  <text x="96" y="330" fill="#ffffff" font-family="PingFang SC,Microsoft YaHei,Noto Sans SC,sans-serif" font-size="64" font-weight="700">简短分享</text>
  <text x="96" y="400" fill="#c7d2fe" font-family="PingFang SC,Microsoft YaHei,Noto Sans SC,sans-serif" font-size="30">${text}</text>
  <text x="96" y="520" fill="#94a3b8" font-family="PingFang SC,Microsoft YaHei,Noto Sans SC,sans-serif" font-size="24">长网址缩短 · 文本分享 · HTML 单页分享</text>
  <rect x="96" y="470" width="180" height="5" rx="2.5" fill="url(#accent)"/>
</svg>`;
}
