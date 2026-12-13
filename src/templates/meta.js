// 页面头部共用的图标、PWA 与社交分享元数据
// 统一放在这里，避免首页/后台/分享页各写一份后逐渐不一致。
import { escapeHtml } from '../utils.js';

/** 图标、PWA、移动端与 Windows 磁贴的通用标签 */
export function appHeadMeta({ siteName, themeColor = '#0b1020' }) {
  const name = escapeHtml(siteName || '简短分享');
  const color = escapeHtml(themeColor);
  return `<meta name="theme-color" content="${color}">
<meta name="application-name" content="${name}">
<meta name="apple-mobile-web-app-title" content="${name}">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="mobile-web-app-capable" content="yes">
<meta name="format-detection" content="telephone=no">
<meta name="msapplication-TileColor" content="${color}">
<meta name="msapplication-TileImage" content="/mstile-150.png">
<meta name="msapplication-config" content="/browserconfig.xml">
<link rel="manifest" href="/site.webmanifest">
<link rel="icon" type="image/x-icon" href="/favicon.ico">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
<link rel="icon" type="image/png" sizes="512x512" href="/icon-512.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="apple-touch-icon-precomposed" sizes="180x180" href="/apple-touch-icon-precomposed.png">
<link rel="mask-icon" href="/mask-icon.svg" color="#f59e0b">`;
}

/** Open Graph + Twitter Card，覆盖微信、Telegram、Discord、Slack 等常见抓取方式 */
export function socialMeta({
  title,
  description,
  url,
  siteName,
  origin,
  image = '/og.jpg',
  imageType = 'image/jpeg',
  imageWidth = 1200,
  imageHeight = 630,
  imageAlt = '',
  type = 'website',
  locale = 'zh_CN',
}) {
  const absoluteImage = /^https?:\/\//i.test(image)
    ? image
    : String(origin || '').replace(/\/+$/, '') + image;
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  const safeUrl = escapeHtml(url);
  const safeImage = escapeHtml(absoluteImage);
  const safeSiteName = escapeHtml(siteName);
  const safeAlt = escapeHtml(imageAlt || title);
  return `<meta name="description" content="${safeDescription}">
<meta property="og:type" content="${escapeHtml(type)}">
<meta property="og:site_name" content="${safeSiteName}">
<meta property="og:title" content="${safeTitle}">
<meta property="og:description" content="${safeDescription}">
<meta property="og:url" content="${safeUrl}">
<meta property="og:image" content="${safeImage}">
<meta property="og:image:secure_url" content="${safeImage}">
<meta property="og:image:type" content="${escapeHtml(imageType)}">
<meta property="og:image:width" content="${Number(imageWidth)}">
<meta property="og:image:height" content="${Number(imageHeight)}">
<meta property="og:image:alt" content="${safeAlt}">
<meta property="og:locale" content="${escapeHtml(locale)}">
<meta property="og:locale:alternate" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${safeTitle}">
<meta name="twitter:description" content="${safeDescription}">
<meta name="twitter:image" content="${safeImage}">
<meta name="twitter:image:alt" content="${safeAlt}">
<link rel="canonical" href="${safeUrl}">`;
}
