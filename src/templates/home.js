// 首页模板：保留go版的布局、橙色控件与交互，去掉外部 CDN 依赖
import { escapeHtml } from '../utils.js';
import { appHeadMeta, socialMeta } from './meta.js';
import { themeHeadScript, themeToggleMarkup, themeToggleScript } from './theme.js';

export function renderHome({ siteName, email, img, origin }) {
  const name = escapeHtml(siteName);
  const contact = String(email || '').trim();
  const safeContact = escapeHtml(contact);
  const contactIsEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const hasCustomBg = Boolean(img && img !== '/bg.svg');
  const pageUrl = String(origin || '').replace(/\/+$/, '') + '/';
  const title = `${siteName} - 长网址缩短，文本分享，Html单页分享`;
  const description = `${siteName} 提供免费短链接生成服务，支持长网址缩短、文本分享、HTML 单页分享和 iframe 嵌套，带密码保护、有效期和阅后即焚。`;
  const structured = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteName,
    url: pageUrl,
    description,
    inLanguage: 'zh-CN',
  }).replace(/</g, '\\u003c');
  const headMeta = `${appHeadMeta({ siteName })}
${socialMeta({ title, description, url: pageUrl, siteName, origin, imageAlt: `${siteName} 分享卡片` })}
<meta name="robots" content="index,follow">
<script type="application/ld+json">${structured}</script>`;
  const apiBase = String(origin || '').replace(/\/+$/, '') + '/api';
  const demoShortUrl = String(origin || '').replace(/\/+$/, '') + '/demo';
  // 帮助里的命令直接使用当前页面地址；脚本按行拼接，避免模板字符串和 shell 反斜杠互相转义
  const curlHelp = [
    "IPadd='https://example.com/very/long/url'",
    "hz='demo'",
    "mm='your-password'",
    '',
    '# 构建单行 JSON 数据（推荐用 printf 避免换行）',
    'json_data=$(printf \'{"longUrl":"%s","shortCode":"%s","password":"%s","expiration":"","burn_after_reading":"false","type":"link"}\' "$IPadd" "$hz" "$mm")',
    '',
    '# -L 跟随重定向，-k 忽略自签证书',
    "curl -Lk --max-time 20 -X POST '" + apiBase + "' \\",
    "  -H 'Content-Type: application/json' \\",
    '  --data "$json_data"',
  ].join('\n');
  const wgetHelp = [
    "IPadd='https://example.com/very/long/url'",
    "hz='demo'",
    "mm='your-password'",
    '',
    '# 构建单行 JSON 数据（推荐用 printf 避免换行）',
    'json_data=$(printf \'{"longUrl":"%s","shortCode":"%s","password":"%s","expiration":"","burn_after_reading":"false","type":"link"}\' "$IPadd" "$hz" "$mm")',
    '',
    '# --no-check-certificate 忽略证书，--max-redirect 跟随重定向',
    'wget --no-check-certificate --max-redirect=10 -qO- \\',
    "  --method=POST '" + apiBase + "' \\",
    "  --header='Content-Type: application/json' \\",
    '  --body-data="$json_data"',
  ].join('\n');
  const jsHelp = [
    '// Node.js 18+',
    '// NODE_TLS_REJECT_UNAUTHORIZED=0 node api.mjs',
    "const api = '" + apiBase + "';",
    'const payload = {',
    "  longUrl: 'https://example.com/very/long/url',",
    "  shortCode: 'demo',",
    "  password: 'your-password',",
    "  expiration: '',",
    "  burn_after_reading: 'false',",
    "  type: 'link'",
    '};',
    '',
    'const response = await fetch(api, {',
    "  method: 'POST',",
    "  headers: { 'Content-Type': 'application/json' },",
    '  body: JSON.stringify(payload),',
    "  redirect: 'follow'",
    '});',
    'console.log(await response.json());',
  ].join('\n');
  const phpHelp = [
    '<?php',
    '// 仅自签证书调试时关闭校验，生产环境请开启证书验证',
    "$api = '" + apiBase + "';",
    '$payload = [',
    "  'longUrl' => 'https://example.com/very/long/url',",
    "  'shortCode' => 'demo',",
    "  'password' => 'your-password',",
    "  'expiration' => '',",
    "  'burn_after_reading' => 'false',",
    "  'type' => 'link'",
    '];',
    '',
    '$ch = curl_init($api);',
    'curl_setopt_array($ch, [',
    '  CURLOPT_POST => true,',
    "  CURLOPT_HTTPHEADER => ['Content-Type: application/json'],",
    '  CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),',
    '  CURLOPT_RETURNTRANSFER => true,',
    '  CURLOPT_FOLLOWLOCATION => true,',
    '  CURLOPT_SSL_VERIFYPEER => false,',
    '  CURLOPT_SSL_VERIFYHOST => false,',
    ']);',
    '$response = curl_exec($ch);',
    'curl_close($ch);',
    'echo $response;',
    '?>',
  ].join('\n');
  const helpResponse = JSON.stringify({
    type: 'link',
    short_url: demoShortUrl,
    URL_NAME: 'demo',
  }, null, 2);
  const helpError = JSON.stringify({ error: '错误！内容不能为空。' }, null, 2);
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script>${themeHeadScript()}</script>
${headMeta}
<title>${name} - 长网址缩短，文本分享，Html单页分享</title>
<style>
:root { color-scheme: dark; }
:root[data-theme="light"] { color-scheme: light; }
@media (prefers-color-scheme: light) { :root:not([data-theme="dark"]) { color-scheme: light; } }
* { box-sizing: border-box; }
html, body { min-height: 100%; }
body {
  margin: 0;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  text-align: center;
  color: #fff;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  background: #0b1020 url('${img}') center / cover no-repeat fixed;
  text-shadow: 0 .05rem .1rem rgba(0, 0, 0, .55);
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}
.cover { width: 100%; max-width: 42em; min-height: 100vh; margin: 0 auto; padding: 1rem 1rem 0; display: flex; flex-direction: column; }
header { margin-bottom: auto; display: flex; align-items: center; justify-content: flex-end; gap: .55rem; }
main { padding: 0 1rem; animation: rise .5s ease both; }
@keyframes rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
h1 { font-size: 2.5rem; font-weight: 700; letter-spacing: .04em; margin: .5rem 0 0; }
.tagline { margin: .6rem 0 2rem; color: rgba(255, 255, 255, .78); font-size: .95rem; letter-spacing: .06em; }
form { width: 100%; max-width: 40rem; margin: 0 auto; }
.input-group { display: flex; width: 100%; margin-bottom: 1rem; position: relative; }
/* 实时校验提示与红框，不依赖提交后的 toast */
.field-error {
  margin: -.65rem 0 .85rem; padding-left: 7.35rem;
  color: #fca5a5; font-size: .76rem; line-height: 1.4;
}
.field-error:empty { display: none; }
.input-group.invalid .form-control,
.input-group.invalid .form-select,
.input-group.invalid .custom-select-trigger { border-color: #f87171; box-shadow: 0 0 0 .16rem rgba(248, 113, 113, .14); }
.input-group-text {
  display: inline-flex; align-items: center; justify-content: center;
  flex: 0 0 auto; min-width: 7.2rem; padding: .5rem .75rem;
  background: #f59e0b; border: 1px solid #f59e0b; border-right: 0;
  color: #1a1206; font-size: .9rem; font-weight: 600;
  border-radius: .35rem 0 0 .35rem; white-space: nowrap;
}
.form-control, .form-select {
  flex: 1 1 auto; min-width: 0; padding: .55rem .75rem;
  background: rgba(8, 13, 28, .72); border: 1px solid #f59e0b; color: #fff;
  font-size: 1rem; line-height: 1.4; border-radius: 0 .35rem .35rem 0;
  outline: none; transition: box-shadow .2s ease, background .2s ease;
  font-family: inherit; text-shadow: none;
}
.form-select { cursor: pointer; }
.form-select option { color: #0b1020; background: #fff; }
/* 自定义下拉框：隐藏系统下拉，改用液态玻璃面板，避免各端原生样式不一致 */
.native-select { position: absolute; width: 1px; height: 1px; padding: 0; border: 0; opacity: 0; pointer-events: none; }
.custom-select { position: relative; flex: 1 1 auto; min-width: 0; text-align: left; }
.custom-select-trigger {
  display: flex; align-items: center; justify-content: space-between; gap: .6rem;
  width: 100%; min-height: 2.55rem; padding: .5rem .8rem;
  background: rgba(8, 13, 28, .55); color: #f8fafc;
  border: 1px solid #f59e0b; border-radius: 0 .35rem .35rem 0;
  font-size: 1rem; line-height: 1.4; text-align: left; cursor: pointer;
  backdrop-filter: blur(14px) saturate(150%); -webkit-backdrop-filter: blur(14px) saturate(150%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .08); text-shadow: none;
  transition: background .2s ease, box-shadow .2s ease, border-color .2s ease;
}
.custom-select-trigger:hover { background: rgba(13, 21, 44, .7); }
.custom-select-trigger:focus-visible, .custom-select.open .custom-select-trigger {
  outline: none; background: rgba(13, 21, 44, .86); border-color: #38bdf8;
  box-shadow: 0 0 0 .2rem rgba(56, 189, 248, .3), inset 0 1px 0 rgba(255, 255, 255, .1);
}
.custom-select-value { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.custom-select-chevron { flex: 0 0 auto; width: 1rem; height: 1rem; opacity: .8; transition: transform .24s ease; }
.custom-select.open .custom-select-chevron { transform: rotate(180deg); }
.custom-select-menu {
  position: absolute; z-index: 60; top: calc(100% + .4rem); left: 0; right: 0;
  margin: 0; padding: .35rem; list-style: none;
  max-height: min(17rem, 55vh); overflow: auto; overscroll-behavior: contain;
  background: rgba(10, 16, 32, .76); border: 1px solid rgba(255, 255, 255, .16); border-radius: .7rem;
  box-shadow: 0 1rem 2.4rem rgba(0, 0, 0, .5), inset 0 1px 0 rgba(255, 255, 255, .08);
  backdrop-filter: blur(24px) saturate(160%); -webkit-backdrop-filter: blur(24px) saturate(160%);
  opacity: 0; visibility: hidden; pointer-events: none;
  transform: translateY(-.35rem) scale(.985); transform-origin: top center;
  transition: opacity .2s ease, transform .2s ease, visibility .2s;
}
.custom-select.open .custom-select-menu { opacity: 1; visibility: visible; pointer-events: auto; transform: none; }
.custom-select.up .custom-select-menu {
  top: auto; bottom: calc(100% + .4rem); transform-origin: bottom center;
  transform: translateY(.35rem) scale(.985);
}
.custom-select.up.open .custom-select-menu { transform: none; }
.custom-select-option {
  display: flex; align-items: center; justify-content: space-between; gap: .6rem;
  width: 100%; padding: .55rem .65rem; border: 0; border-radius: .45rem;
  background: transparent; color: rgba(255, 255, 255, .86);
  font-size: .95rem; line-height: 1.35; text-align: left; cursor: pointer; text-shadow: none;
  transition: background .16s ease, color .16s ease;
}
.custom-select-option:hover, .custom-select-option.active { background: rgba(56, 189, 248, .16); color: #e0f2fe; }
.custom-select-option.selected { color: #7dd3fc; }
.custom-select-option-text { display: flex; flex-direction: column; min-width: 0; }
.custom-select-desc {
  margin-top: .15rem; color: rgba(255, 255, 255, .48);
  font-size: .76rem; line-height: 1.35; white-space: normal;
}
.custom-select-option:hover .custom-select-desc, .custom-select-option.active .custom-select-desc { color: rgba(224, 242, 254, .7); }
.custom-select-check { flex: 0 0 auto; width: .95rem; height: .95rem; opacity: 0; }
.custom-select-option.selected .custom-select-check { opacity: 1; }
.form-control::placeholder { color: rgba(255, 255, 255, .45); }
.form-control:focus, .form-select:focus { background: rgba(8, 13, 28, .9); border-color: #38bdf8; box-shadow: 0 0 0 .2rem rgba(56, 189, 248, .3); }
textarea.form-control { min-height: 8rem; resize: vertical; border-radius: .35rem; border-left: 1px solid #f59e0b; }
textarea.form-control.standalone { border-radius: .35rem; }
.tooltip {
  position: absolute; left: 50%; top: -.7rem; transform: translate(-50%, -100%) scale(.96);
  background: linear-gradient(135deg, #4f46e5, #7c3aed); color: #fff;
  padding: .5rem .75rem; border-radius: .5rem; font-size: .82rem; line-height: 1.4;
  max-width: min(24rem, 90vw); white-space: normal; text-align: left;
  opacity: 0; pointer-events: none; transition: opacity .22s ease, transform .22s ease;
  z-index: 20; box-shadow: 0 .5rem 1.5rem rgba(79, 70, 229, .45); text-shadow: none;
}
.tooltip::after {
  content: ""; position: absolute; top: 100%; left: 50%; transform: translateX(-50%);
  border: 6px solid transparent; border-top-color: #6d3bdc;
}
.tooltip.show { opacity: 1; transform: translate(-50%, -100%) scale(1); }
button { font-family: inherit; }
#submit {
  width: 100%; margin-top: .5rem; padding: .7rem 1.25rem;
  border: 0; border-radius: .5rem; cursor: pointer;
  background: linear-gradient(135deg, #2563eb, #1d4ed8); color: #fff;
  font-size: 1.1rem; font-weight: 600; letter-spacing: .08em;
  box-shadow: 0 .5rem 1.4rem rgba(37, 99, 235, .35);
  transition: transform .15s ease, box-shadow .2s ease, filter .2s ease, opacity .2s ease;
  text-shadow: none;
}
#submit:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 .7rem 1.8rem rgba(37, 99, 235, .5); filter: brightness(1.08); }
#submit:active:not(:disabled) { transform: scale(.985); }
#submit:disabled { opacity: .55; cursor: not-allowed; filter: grayscale(.2); }
.result { margin-top: 1.25rem; padding: 1rem; border: 1px solid rgba(74, 222, 128, .4); border-radius: .6rem; background: rgba(22, 101, 52, .38); backdrop-filter: blur(8px); text-align: center; animation: rise .35s ease both; }
.result .lead { margin: .2rem 0; font-size: 1.02rem; word-break: break-all; }
#shortUrl { font-weight: 700; color: #bbf7d0; }
.result-actions { display: flex; gap: .6rem; justify-content: center; flex-wrap: wrap; margin-top: .7rem; }
.qr-box { display: flex; flex-direction: column; align-items: center; gap: .45rem; margin-top: .95rem; }
.qr-box[hidden] { display: none; }
.qr-box img {
  width: min(180px, 58vw); height: auto; padding: .55rem;
  background: #fff; border-radius: .75rem;
  filter: none; image-rendering: pixelated;
  box-shadow: 0 .35rem 1rem rgba(0, 0, 0, .18);
}
/* 二维码始终固定白底黑码，不跟随夜间主题反色，保证扫码识别率 */
:root[data-theme="dark"] .qr-box img {
  background: #fff;
  box-shadow: 0 .35rem 1.1rem rgba(0, 0, 0, .45), 0 0 0 1px rgba(255, 255, 255, .16);
}
.qr-box span { color: rgba(220, 252, 231, .78); font-size: .72rem; }
.btn-success {
  padding: .5rem 1rem; border: 1px solid rgba(134, 239, 172, .55); border-radius: .45rem;
  background: rgba(22, 163, 74, .85); color: #fff; font-size: .92rem; cursor: pointer;
  transition: transform .15s ease, background .2s ease, box-shadow .2s ease;
}
.btn-success:hover { background: #16a34a; transform: translateY(-1px); box-shadow: 0 .4rem 1rem rgba(22, 163, 74, .35); }
.btn-success:active { transform: scale(.97); }
footer { margin-top: auto; padding: 2.5rem 0 1.5rem; }
.contact { color: rgba(255, 255, 255, .72); font-size: .86rem; overflow-wrap: anywhere; }
.contact a { color: #fcd34d; text-decoration: none; border-bottom: 1px dashed rgba(252, 211, 77, .45); }
.contact a:hover { color: #fde68a; }
.theme-toggle {
  width: 2.5rem; height: 2.5rem; display: grid; place-items: center;
  border-radius: .8rem; border: 1px solid rgba(255, 255, 255, .22);
  background: rgba(8, 13, 28, .45); color: #e2e8f0; cursor: pointer;
  backdrop-filter: blur(14px) saturate(150%); -webkit-backdrop-filter: blur(14px) saturate(150%);
  box-shadow: 0 .5rem 1.2rem rgba(0, 0, 0, .18); text-shadow: none;
  transition: background .2s ease, color .2s ease, transform .16s ease, border-color .2s ease;
}
.theme-toggle:hover { background: rgba(255, 255, 255, .16); color: #fff; transform: translateY(-1px); }
.theme-toggle:active { transform: scale(.93); }
.theme-toggle svg { width: 1.15rem; height: 1.15rem; }
.help-toggle, .history-toggle {
  width: 2.5rem; height: 2.5rem; display: grid; place-items: center;
  border-radius: .8rem; border: 1px solid rgba(255, 255, 255, .22);
  background: rgba(8, 13, 28, .45); color: #e2e8f0; cursor: pointer;
  backdrop-filter: blur(14px) saturate(150%); -webkit-backdrop-filter: blur(14px) saturate(150%);
  box-shadow: 0 .5rem 1.2rem rgba(0, 0, 0, .18);
  transition: background .2s ease, color .2s ease, transform .16s ease, border-color .2s ease;
}
.help-toggle:hover, .history-toggle:hover { background: rgba(255, 255, 255, .16); color: #fff; transform: translateY(-1px); }
.help-toggle:active, .history-toggle:active { transform: scale(.93); }
.help-toggle svg, .history-toggle svg { width: 1.2rem; height: 1.2rem; }
.history-toggle { position: relative; }
.history-count {
  position: absolute; top: -.28rem; right: -.28rem; min-width: 1.1rem; height: 1.1rem;
  padding: 0 .25rem; display: grid; place-items: center;
  border-radius: 999px; border: 1px solid rgba(8, 13, 28, .7);
  background: #f59e0b; color: #1a1206; font-size: .62rem; font-weight: 800;
  font-variant-numeric: tabular-nums; box-shadow: 0 .18rem .5rem rgba(0, 0, 0, .28);
}
.history-count[hidden] { display: none; }
.theme-sun { display: none; }
:root[data-theme="dark"] .theme-sun { display: block; }
:root[data-theme="dark"] .theme-moon { display: none; }
/* 使用帮助：内容较多时由内部滚动，标题固定，不把背景页面撑高 */
.help-dialog {
  width: min(780px, calc(100vw - 1rem));
  max-height: min(90dvh, 920px);
  margin: auto; padding: 0;
  color: #e2e8f0; text-align: left; text-shadow: none;
  border: 1px solid rgba(255, 255, 255, .2); border-radius: 1.15rem;
  background: rgba(8, 13, 28, .9);
  box-shadow: 0 2rem 6rem rgba(0, 0, 0, .52);
  backdrop-filter: blur(26px) saturate(160%); -webkit-backdrop-filter: blur(26px) saturate(160%);
  overflow: hidden;
}
.help-dialog::backdrop { background: rgba(2, 6, 23, .68); backdrop-filter: blur(5px); }
.help-dialog[open] { animation: help-rise .24s ease both; }
@keyframes help-rise { from { opacity: 0; transform: translateY(10px) scale(.985); } to { opacity: 1; transform: none; } }
.help-shell { display: flex; flex-direction: column; max-height: min(90dvh, 920px); }
.help-head {
  position: sticky; top: 0; z-index: 2; display: flex; align-items: flex-start;
  justify-content: space-between; gap: 1rem; padding: .9rem 1.1rem;
  background: rgba(8, 13, 28, .94); border-bottom: 1px solid rgba(255, 255, 255, .12);
  backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
}
.help-head h2 { margin: 0; font-size: 1.1rem; letter-spacing: .03em; }
.help-head p { margin: .28rem 0 0; color: rgba(226, 232, 240, .68); font-size: .76rem; }
.help-close {
  flex: 0 0 auto; width: 2.2rem; height: 2.2rem; display: grid; place-items: center;
  border-radius: .65rem; border: 1px solid rgba(255, 255, 255, .18);
  background: rgba(255, 255, 255, .08); color: #e2e8f0; cursor: pointer;
  transition: background .18s ease, transform .15s ease;
}
.help-close:hover { background: rgba(248, 113, 113, .2); transform: rotate(4deg); }
.help-close:active { transform: scale(.92); }
.help-close svg { width: 1rem; height: 1rem; }
.help-scroll { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 1rem 1.1rem 1.4rem; }
.help-scroll::-webkit-scrollbar { width: 8px; }
.help-scroll::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, .2); border-radius: 99px; }
.help-intro { margin: 0 0 .9rem; color: rgba(226, 232, 240, .82); font-size: .86rem; line-height: 1.65; }
.help-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .6rem; }
.help-card {
  padding: .72rem .8rem; border: 1px solid rgba(255, 255, 255, .13);
  border-radius: .7rem; background: rgba(255, 255, 255, .055);
}
.help-card h3 { margin: 0 0 .3rem; color: #fcd34d; font-size: .86rem; }
.help-card p, .help-card li { margin: 0; color: rgba(226, 232, 240, .78); font-size: .78rem; line-height: 1.6; }
.help-card ul { margin: .2rem 0 0; padding-left: 1.1rem; }
.help-card li + li { margin-top: .2rem; }
.help-card code, .help-inline {
  padding: .08rem .3rem; border-radius: .28rem;
  background: rgba(255, 255, 255, .1); color: #fde68a;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: .74rem;
}
.help-section { margin-top: 1rem; }
.help-section h3 { margin: 0 0 .4rem; font-size: .95rem; color: #e2e8f0; }
.help-section > p { margin: 0 0 .7rem; color: rgba(226, 232, 240, .72); font-size: .8rem; line-height: 1.6; }
.help-tabs { display: flex; flex-wrap: wrap; gap: .35rem; margin: .7rem 0 .55rem; }
.help-tab {
  padding: .4rem .7rem; border: 1px solid rgba(255, 255, 255, .16);
  border-radius: .5rem; background: rgba(255, 255, 255, .06);
  color: rgba(226, 232, 240, .76); font: inherit; font-size: .76rem; cursor: pointer;
  transition: background .18s ease, color .18s ease, border-color .18s ease, transform .15s ease;
}
.help-tab:hover { background: rgba(255, 255, 255, .12); color: #fff; transform: translateY(-1px); }
.help-tab[aria-selected="true"] { background: rgba(245, 158, 11, .24); border-color: rgba(245, 158, 11, .55); color: #fde68a; }
.help-tab:focus-visible, .help-copy:focus-visible, .help-close:focus-visible, .help-toggle:focus-visible, .history-toggle:focus-visible { outline: 2px solid #fcd34d; outline-offset: 2px; }
.help-code-box { position: relative; margin-top: .45rem; }
.help-code-panel[hidden] { display: none; }
.help-code-box pre {
  margin: 0; padding: 2.15rem 1rem 1rem; overflow: auto;
  border: 1px solid rgba(255, 255, 255, .12); border-radius: .7rem;
  background: #050a16; color: #dbeafe;
  font: .76rem/1.62 ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace;
  tab-size: 2; white-space: pre;
}
.help-code-box code { font: inherit; }
.help-copy {
  position: absolute; top: .5rem; right: .55rem; z-index: 1;
  padding: .28rem .55rem; border: 1px solid rgba(255, 255, 255, .18);
  border-radius: .4rem; background: rgba(15, 23, 42, .85); color: #bae6fd;
  font: inherit; font-size: .7rem; cursor: pointer;
  transition: background .18s ease, color .18s ease;
}
.help-copy:hover { background: rgba(37, 99, 235, .35); color: #fff; }
.help-copy:active { transform: scale(.95); }
.help-note {
  margin-top: .7rem; padding: .65rem .75rem; border-left: 3px solid rgba(245, 158, 11, .7);
  border-radius: .35rem; background: rgba(245, 158, 11, .09);
  color: rgba(254, 243, 199, .86); font-size: .78rem; line-height: 1.6;
}
.help-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .35rem .8rem; }
.help-field { display: flex; gap: .45rem; align-items: baseline; font-size: .76rem; line-height: 1.55; }
.help-field code { flex: 0 0 auto; color: #93c5fd; }
.help-field span { color: rgba(226, 232, 240, .72); }
.help-section code, .help-field span { overflow-wrap: anywhere; }
.help-response pre { margin-top: .45rem; }
/* 历史记录：按日期分组，卡片本身是按钮，点击回填首页表单 */
.history-dialog { width: min(760px, calc(100vw - 1rem)); }
.history-note {
  margin: 0 0 .9rem; padding: .55rem .7rem;
  border: 1px solid rgba(245, 158, 11, .24); border-radius: .55rem;
  background: rgba(245, 158, 11, .08); color: rgba(254, 243, 199, .82);
  font-size: .74rem; line-height: 1.55;
}
.history-list { display: flex; flex-direction: column; gap: 1rem; }
.history-list[hidden] { display: none; }
.history-group { min-width: 0; }
.history-date {
  display: flex; align-items: center; gap: .55rem; margin: 0 0 .5rem;
  color: #fcd34d; font-size: .78rem; font-weight: 800; letter-spacing: .04em;
}
.history-date::after { content: ""; flex: 1 1 auto; height: 1px; background: rgba(255, 255, 255, .13); }
.history-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .55rem; }
.history-card {
  width: 100%; min-width: 0; padding: .7rem .75rem; appearance: none;
  border: 1px solid rgba(255, 255, 255, .13); border-radius: .72rem;
  background: rgba(255, 255, 255, .055); color: #e2e8f0;
  font: inherit; text-align: left; cursor: pointer; text-shadow: none;
  transition: transform .16s ease, background .2s ease, border-color .2s ease, box-shadow .2s ease;
}
.history-card:hover {
  transform: translateY(-2px); background: rgba(255, 255, 255, .1);
  border-color: rgba(252, 211, 77, .42); box-shadow: 0 .5rem 1.2rem rgba(0, 0, 0, .18);
}
.history-card:active { transform: scale(.985); }
.history-card:focus-visible { outline: 2px solid #fcd34d; outline-offset: 2px; }
.history-card-top { display: flex; align-items: center; justify-content: space-between; gap: .55rem; }
.history-code {
  min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  color: #fde68a; font-size: .84rem; font-weight: 800;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
}
.history-time { flex: 0 0 auto; color: rgba(226, 232, 240, .55); font-size: .68rem; font-variant-numeric: tabular-nums; }
.history-content {
  margin: .4rem 0 .5rem; color: rgba(226, 232, 240, .78); font-size: .76rem; line-height: 1.55;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
  overflow: hidden; overflow-wrap: anywhere;
}
.history-meta { display: flex; align-items: center; flex-wrap: wrap; gap: .28rem; }
.history-badge {
  display: inline-flex; align-items: center; min-height: 1.2rem; padding: .1rem .4rem;
  border-radius: 999px; border: 1px solid rgba(255, 255, 255, .12);
  background: rgba(255, 255, 255, .065); color: rgba(226, 232, 240, .74);
  font-size: .65rem; font-weight: 700; white-space: nowrap;
}
.history-badge.type { color: #bfdbfe; border-color: rgba(96, 165, 250, .24); background: rgba(37, 99, 235, .14); }
.history-badge.pwd { color: #fde68a; border-color: rgba(245, 158, 11, .24); background: rgba(245, 158, 11, .12); }
.history-badge.burn { color: #fecaca; border-color: rgba(248, 113, 113, .24); background: rgba(220, 38, 38, .12); }
.history-empty {
  padding: 2.2rem .9rem; border: 1px dashed rgba(255, 255, 255, .16); border-radius: .8rem;
  display: flex; flex-direction: column; align-items: center; gap: .45rem;
  color: rgba(226, 232, 240, .62); text-align: center;
}
.history-empty[hidden] { display: none; }
.history-empty svg { width: 2.2rem; height: 2.2rem; color: rgba(252, 211, 77, .72); }
.history-empty strong { color: #e2e8f0; font-size: .9rem; }
.history-empty span { font-size: .76rem; line-height: 1.5; }

::selection { background: rgba(56, 189, 248, .38); color: inherit; }
#loading-overlay {
  position: fixed; inset: 0; z-index: 999; display: none;
  align-items: center; justify-content: center; flex-direction: column; gap: 1rem;
  background: rgba(3, 7, 18, .62); backdrop-filter: blur(6px);
}
#loading-overlay.show { display: flex; }
.spinner {
  width: 3rem; height: 3rem; border-radius: 50%;
  border: 3px solid rgba(245, 158, 11, .22); border-top-color: #f59e0b;
  animation: spin .9s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
#loading-text { color: #fbbf24; font-size: 1.15rem; font-weight: 600; letter-spacing: .1em; }
#loading-hint { color: rgba(255, 255, 255, .65); font-size: .82rem; min-height: 1.2em; }
#toast {
  position: fixed; left: 50%; top: max(1.1rem, env(safe-area-inset-top)); bottom: auto;
  transform: translate(-50%, -14px);
  z-index: 1200; max-width: min(30rem, calc(100vw - 2rem));
  display: flex; align-items: center; gap: .55rem;
  padding: .72rem 1rem; border-radius: .75rem;
  font-size: .9rem; font-weight: 700; line-height: 1.45; text-align: left;
  color: #eff6ff; background: rgba(30, 64, 175, .97);
  border: 1px solid rgba(96, 165, 250, .75);
  box-shadow: 0 .9rem 2.2rem rgba(0, 0, 0, .34), 0 0 0 .18rem rgba(59, 130, 246, .13);
  opacity: 0; pointer-events: none;
  transition: opacity .22s ease, transform .22s ease; text-shadow: none;
}
#toast::before {
  content: ""; flex: 0 0 auto; width: .55rem; height: .55rem; border-radius: 50%;
  background: #93c5fd; box-shadow: 0 0 0 .2rem rgba(147, 197, 253, .2);
}
#toast.show { opacity: 1; transform: translate(-50%, 0); }
#toast.success {
  color: #ecfdf5; background: rgba(5, 150, 105, .97);
  border-color: rgba(52, 211, 153, .8);
  box-shadow: 0 .9rem 2.2rem rgba(0, 0, 0, .34), 0 0 0 .18rem rgba(16, 185, 129, .16);
}
#toast.success::before { background: #6ee7b7; box-shadow: 0 0 0 .2rem rgba(110, 231, 183, .2); }
#toast.error, #toast.warn, #toast.warning {
  color: #fef2f2; background: rgba(185, 28, 28, .97);
  border-color: rgba(248, 113, 113, .85);
  box-shadow: 0 .9rem 2.2rem rgba(0, 0, 0, .34), 0 0 0 .18rem rgba(239, 68, 68, .16);
}
#toast.error::before, #toast.warn::before, #toast.warning::before {
  background: #fca5a5; box-shadow: 0 0 0 .2rem rgba(252, 165, 165, .2);
}
@media (max-width: 576px) {
  .cover { padding: .75rem .75rem 0; }
  h1 { font-size: 1.95rem; }
  .tagline { margin-bottom: 1.4rem; font-size: .82rem; }
  main { padding: 0 .25rem; }
  #input-container .input-group { display: block; margin-bottom: 1rem; }
  #input-container .input-group-text { display: flex; width: 100%; min-width: 0; border-right: 1px solid #f59e0b; border-radius: .35rem .35rem 0 0; }
  #input-container .form-control, #input-container .form-select { width: 100%; border-radius: 0 0 .35rem .35rem; }
  #input-container .custom-select { width: 100%; }
  #input-container .custom-select-trigger { border-radius: 0 0 .35rem .35rem; font-size: 16px; }
  #input-container textarea.form-control, textarea.form-control.standalone { border-radius: .35rem; }
  .field-error { padding-left: 0; margin-top: -.55rem; }
  .form-control, .form-select { font-size: 16px; }
  .result-actions { flex-direction: column; }
  .btn-success { width: 100%; }
  body { background-attachment: scroll; }
  .help-dialog { width: calc(100vw - .7rem); max-height: 92dvh; border-radius: 1rem; }
  .help-shell { max-height: 92dvh; }
  .help-head { padding: .75rem .8rem; }
  .help-scroll { padding: .8rem .8rem 1.1rem; }
  .history-cards { grid-template-columns: 1fr; }
  .history-card { padding: .65rem .7rem; }
  .help-grid, .help-fields { grid-template-columns: 1fr; }
  .help-tabs { gap: .3rem; }
  .help-tab { padding: .38rem .58rem; font-size: .74rem; }
  .help-code-box pre { font-size: .72rem; padding-top: 2.2rem; }
  .help-field { font-size: .74rem; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
/* 日间主题：默认彩色渐变背景 */
:root[data-theme="light"] body {
  color: #0f172a; text-shadow: none; background-color: #eef2fb;
  background-image:
    radial-gradient(900px 620px at 8% 4%, rgba(245, 158, 11, .3), transparent 62%),
    radial-gradient(860px 650px at 92% 10%, rgba(124, 58, 237, .26), transparent 60%),
    radial-gradient(900px 700px at 55% 106%, rgba(6, 182, 212, .2), transparent 62%),
    linear-gradient(150deg, #fbf6ec, #eef1ff 48%, #e8f7fb);
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
}
:root[data-theme="light"] body.has-custom-bg {
  background-image: linear-gradient(rgba(246, 249, 255, .78), rgba(232, 238, 250, .86)), url('${img}');
}
:root[data-theme="light"] .tagline { color: #475569; }
:root[data-theme="light"] .form-control,
:root[data-theme="light"] .custom-select-trigger {
  background: rgba(255, 255, 255, .78); color: #0f172a; border-color: #d97706;
}
:root[data-theme="light"] .form-control:focus,
:root[data-theme="light"] .custom-select-trigger:focus-visible,
:root[data-theme="light"] .custom-select.open .custom-select-trigger {
  background: rgba(255, 255, 255, .94); border-color: #0284c7;
  box-shadow: 0 0 0 .2rem rgba(2, 132, 199, .2);
}
:root[data-theme="light"] .form-control::placeholder { color: rgba(15, 23, 42, .42); }
:root[data-theme="light"] .field-error { color: #b91c1c; }
:root[data-theme="light"] .custom-select-menu {
  background: rgba(255, 255, 255, .92); border-color: rgba(15, 23, 42, .12);
  box-shadow: 0 1rem 2.4rem rgba(15, 23, 42, .18);
}
:root[data-theme="light"] .custom-select-option { color: #1e293b; }
:root[data-theme="light"] .custom-select-option:hover,
:root[data-theme="light"] .custom-select-option.active { background: rgba(2, 132, 199, .12); color: #075985; }
:root[data-theme="light"] .custom-select-option.selected { color: #0369a1; }
:root[data-theme="light"] .custom-select-desc { color: rgba(15, 23, 42, .5); }
:root[data-theme="light"] .custom-select-option:hover .custom-select-desc,
:root[data-theme="light"] .custom-select-option.active .custom-select-desc { color: rgba(7, 89, 133, .75); }
:root[data-theme="light"] .result { background: rgba(220, 252, 231, .82); border-color: rgba(22, 163, 74, .35); }
:root[data-theme="light"] .result .lead { color: #14532d; }
:root[data-theme="light"] #shortUrl { color: #15803d; }
:root[data-theme="light"] .qr-box span { color: #166534; }
:root[data-theme="light"] .contact { color: #475569; }
:root[data-theme="light"] .contact a { color: #b45309; border-bottom-color: rgba(180, 83, 9, .4); }
:root[data-theme="light"] .contact a:hover { color: #92400e; }
:root[data-theme="light"] .theme-toggle {
  background: rgba(255, 255, 255, .62); border-color: rgba(15, 23, 42, .12); color: #475569;
}
:root[data-theme="light"] .theme-toggle:hover { background: rgba(255, 255, 255, .92); color: #0f172a; }
:root[data-theme="light"] .help-toggle,
:root[data-theme="light"] .history-toggle {
  background: rgba(255, 255, 255, .62); border-color: rgba(15, 23, 42, .12); color: #475569;
}
:root[data-theme="light"] .help-toggle:hover,
:root[data-theme="light"] .history-toggle:hover { background: rgba(255, 255, 255, .92); color: #0f172a; }
:root[data-theme="light"] .help-dialog {
  color: #0f172a; border-color: rgba(15, 23, 42, .14);
  background: rgba(255, 255, 255, .9);
  box-shadow: 0 2rem 6rem rgba(15, 23, 42, .28);
}
:root[data-theme="light"] .help-head {
  background: linear-gradient(110deg, rgba(214, 223, 246, .98), rgba(233, 213, 255, .92));
  border-bottom-color: rgba(15, 23, 42, .1);
}
:root[data-theme="light"] .help-head p { color: #64748b; }
:root[data-theme="light"] .help-close {
  border-color: rgba(15, 23, 42, .14); background: rgba(15, 23, 42, .05); color: #475569;
}
:root[data-theme="light"] .help-close:hover { background: rgba(220, 38, 38, .1); color: #b91c1c; }
:root[data-theme="light"] .help-intro,
:root[data-theme="light"] .help-card p,
:root[data-theme="light"] .help-card li,
:root[data-theme="light"] .help-section > p,
:root[data-theme="light"] .help-field span { color: #475569; }
:root[data-theme="light"] .help-card {
  border-color: rgba(15, 23, 42, .08); background: rgba(255, 255, 255, .62);
}
:root[data-theme="light"] .help-card h3 { color: #b45309; }
:root[data-theme="light"] .help-card code,
:root[data-theme="light"] .help-inline { background: rgba(15, 23, 42, .07); color: #92400e; }
:root[data-theme="light"] .help-section h3 { color: #0f172a; }
:root[data-theme="light"] .help-tab {
  border-color: rgba(15, 23, 42, .12); background: rgba(255, 255, 255, .7); color: #475569;
}
:root[data-theme="light"] .help-tab:hover { background: #fff; color: #0f172a; }
:root[data-theme="light"] .help-tab[aria-selected="true"] {
  background: rgba(245, 158, 11, .16); border-color: rgba(217, 119, 6, .5); color: #92400e;
}
:root[data-theme="light"] .help-field code { color: #1d4ed8; }
:root[data-theme="light"] .help-note {
  background: rgba(245, 158, 11, .1); color: #92400e;
}
:root[data-theme="light"] .help-scroll::-webkit-scrollbar-thumb { background: rgba(15, 23, 42, .2); }
:root[data-theme="light"] .history-note {
  border-color: rgba(217, 119, 6, .22); background: rgba(245, 158, 11, .09); color: #92400e;
}
:root[data-theme="light"] .history-date { color: #b45309; }
:root[data-theme="light"] .history-date::after { background: rgba(15, 23, 42, .12); }
:root[data-theme="light"] .history-card {
  border-color: rgba(15, 23, 42, .1); background: rgba(255, 255, 255, .68); color: #0f172a;
}
:root[data-theme="light"] .history-card:hover {
  background: #fff; border-color: rgba(217, 119, 6, .4); box-shadow: 0 .5rem 1.2rem rgba(15, 23, 42, .1);
}
:root[data-theme="light"] .history-code { color: #92400e; }
:root[data-theme="light"] .history-time { color: #64748b; }
:root[data-theme="light"] .history-content { color: #475569; }
:root[data-theme="light"] .history-badge { border-color: rgba(15, 23, 42, .1); background: rgba(15, 23, 42, .05); color: #475569; }
:root[data-theme="light"] .history-badge.type { color: #1d4ed8; border-color: rgba(37, 99, 235, .18); background: rgba(37, 99, 235, .08); }
:root[data-theme="light"] .history-badge.pwd { color: #92400e; border-color: rgba(217, 119, 6, .18); background: rgba(245, 158, 11, .1); }
:root[data-theme="light"] .history-badge.burn { color: #b91c1c; border-color: rgba(220, 38, 38, .18); background: rgba(220, 38, 38, .08); }
:root[data-theme="light"] .history-empty {
  border-color: rgba(15, 23, 42, .16); color: #64748b;
}
:root[data-theme="light"] .history-empty svg { color: #b45309; }
:root[data-theme="light"] .history-empty strong { color: #0f172a; }
:root[data-theme="light"] #loading-overlay { background: rgba(241, 245, 249, .72); }
:root[data-theme="light"] #loading-text { color: #b45309; }
:root[data-theme="light"] #loading-hint { color: #475569; }
html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
/* 触屏设备统一 16px，避免 iOS/WebView 聚焦输入框时自动放大页面 */
@media (pointer: coarse) {
  input, select, textarea, .custom-select-trigger { font-size: 16px !important; }
}
</style>
</head>
<body${hasCustomBg ? ' class="has-custom-bg"' : ''}>
<div id="toast" role="status" aria-live="polite"></div>
<div id="loading-overlay" role="status" aria-live="polite" aria-hidden="true">
  <div class="spinner"></div>
  <div id="loading-text">生成中...</div>
  <div id="loading-hint"></div>
</div>
<div class="cover">
  <header>
    <button class="history-toggle" id="history-toggle" type="button" title="历史记录" aria-label="历史记录" aria-haspopup="dialog" aria-controls="history-dialog">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 12a8.8 8.8 0 1 0 2.8-6.4"/><path d="M3.2 4.3v4.9H8"/><path d="M12 7.2v5.1l3.2 2"/></svg>
      <span class="history-count" id="history-count" hidden aria-hidden="true"></span>
    </button>
    <button class="help-toggle" id="help-toggle" type="button" title="使用帮助" aria-label="打开使用帮助" aria-haspopup="dialog" aria-controls="help-dialog">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.1a2.6 2.6 0 1 1 4.1 2.2c-.9.6-1.7 1-1.7 2.1"/><path d="M12 16.8h.01"/></svg>
    </button>
    ${themeToggleMarkup()}
  </header>
  <main>
    <h1>${name}</h1>
    <p class="tagline">长网址缩短 · 文本分享 · HTML 单页分享</p>
    <div id="input-container">
      <form id="create-form" novalidate>
        <div class="input-group">
          <span class="input-group-text">请选择功能</span>
          <select class="form-select" id="type" name="type">
            <option value="link" data-tooltip="将长网址转换为短链接，支持 HTTP 重定向和 WebSocket 转发">缩短链接</option>
            <option value="html" data-tooltip="直接渲染展示 HTML 内容，适用于网页片段和静态页面">HTML网页</option>
            <option value="text" data-tooltip="纯text文本内容响应展示，没有任何 HTML 参与，适用于代码片段和文本分享">txt文本</option>
            <option value="page" data-tooltip="使用 HTML 模板展示文本内容，支持更好的页面排版以及文字调色，适用于日志分享">网页文本</option>
            <option value="iframe" data-tooltip="通过 iframe 嵌入外部网页，支持完整页面展示">iframe网页</option>
          </select>
          <div class="tooltip" id="typeTooltip" role="tooltip"></div>
        </div>
        <div class="input-group">
          <span class="input-group-text">请输入后缀</span>
          <input type="text" class="form-control" id="shortCode" placeholder="可选，留空随机生成" maxlength="120" autocomplete="off" aria-describedby="shortCode-error">
        </div>
        <p class="field-error" id="shortCode-error" aria-live="polite"></p>
        <div class="input-group">
          <span class="input-group-text" title="请务必牢记后缀密码，忘记将无法修改，只能联系站长删除！">请设定密码</span>
          <input type="text" class="form-control" id="password" placeholder="可选，此密码保护后缀，防止他人修改" maxlength="120" minlength="4" autocomplete="new-password" aria-describedby="password-error">
        </div>
        <p class="field-error" id="password-error" aria-live="polite"></p>
        <div class="input-group">
          <span class="input-group-text" title="设置后访问短链内容需要输入此密码，留空表示不需要密码">访 问 密 码</span>
          <input type="text" class="form-control" id="accessPassword" placeholder="可选，访问短链时需输入此密码验证" maxlength="200" minlength="4" autocomplete="new-password" aria-describedby="accessPassword-error">
        </div>
        <p class="field-error" id="accessPassword-error" aria-live="polite"></p>
        <div class="input-group">
          <span class="input-group-text" title="过期后将会自动删除，并释放后缀，其他人将可使用！">有 效 时 长</span>
          <select class="form-select" id="expiration" name="expiration">
            <option value="">永久有效</option>
            <option value="5">5分钟</option>
            <option value="10">10分钟</option>
            <option value="30">30分钟</option>
            <option value="60">1小时</option>
            <option value="600">10小时</option>
            <option value="1440" selected>1天</option>
            <option value="10080">1周</option>
            <option value="43200">1个月</option>
            <option value="31536000">1年</option>
            <option value="custom">自定义</option>
          </select>
          <input type="number" class="form-control" id="expirationCustom" placeholder="1–5270400 分钟" min="1" max="5270400" step="1" inputmode="numeric" style="display:none;" aria-describedby="expirationCustom-error">
        </div>
        <p class="field-error" id="expirationCustom-error" aria-live="polite"></p>
        <div class="input-group">
          <span class="input-group-text" title="启用后打开一次将自动删除，并释放后缀，其他人将可使用！">阅 后 即 焚</span>
          <select class="form-select" id="burn_after_reading">
            <option value="false" selected>不启用</option>
            <option value="true">启用</option>
          </select>
        </div>
        <div class="input-group" style="display:block;">
          <textarea class="form-control standalone" id="userInput" rows="5" placeholder="长网址或文本内容或HTML源代码" style="width:100%;" maxlength="100000" required aria-describedby="userInput-error"></textarea>
        </div>
        <p class="field-error" id="userInput-error" aria-live="polite"></p>
        <button type="submit" id="submit">生成</button>
      </form>
    </div>
    <div id="result" class="result" hidden>
      <p class="lead">生成成功！</p>
      <p class="lead" id="shortUrl"></p>
      <div class="result-actions">
        <button type="button" class="btn-success" onclick="openShortUrl()">打开短链接</button>
        <button type="button" class="btn-success" onclick="copyShortUrl()">复制短链接</button>
      </div>
      <div class="qr-box" id="qrBox" hidden>
        <img id="qrImage" alt="短链接二维码" width="180" height="180" decoding="async">
        <span>扫码可打开 · 右键图片可保存</span>
      </div>
    </div>
  </main>
  <footer>
    ${safeContact ? `<div class="contact">联系站长：${contactIsEmail ? `<a href="mailto:${safeContact}">${safeContact}</a>` : `<span class="contact-value">${safeContact}</span>`}</div>` : ''}
  </footer>
</div>

<dialog class="help-dialog" id="help-dialog" aria-labelledby="help-title">
  <div class="help-shell">
    <div class="help-head">
      <div>
        <h2 id="help-title">使用帮助</h2>
        <p>从首页使用到 API 调用，一页介绍完</p>
      </div>
      <button class="help-close" type="button" data-help-close aria-label="关闭帮助" title="关闭">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
    </div>
    <div class="help-scroll">
      <p class="help-intro">按下面的顺序填写即可生成短链。带“可选”的项留空也能提交；修改已有后缀时，需要提供当初设置的后缀密码。</p>

      <div class="help-grid">
        <article class="help-card">
          <h3>1. 选择功能</h3>
          <ul>
            <li><strong>缩短链接</strong>：302 跳转到目标网址，可继续拼接子路径和查询参数。</li>
            <li><strong>HTML网页</strong>：直接渲染返回你提交的 HTML 代码，适合静态页面或网页片段。</li>
            <li><strong>txt文本</strong>：以text纯文本返回，不解析 HTML，适合代码片段和日志。</li>
            <li><strong>网页文本</strong>：套用本站排版模板，支持页面内调色和字号按钮。</li>
            <li><strong>iframe网页</strong>：把目标网址嵌入 iframe；curl/wget 访问时直接跳转。</li>
          </ul>
        </article>
        <article class="help-card">
          <h3>2. 后缀</h3>
          <p>也就是短链后面的路径。留空会自动生成 8 位随机后缀；可自定义填写，不能包含 <code>/</code>。<code>api</code>、<code>admin</code> 等保留路径不能使用。</p>
        </article>
        <article class="help-card">
          <h3>3. 后缀密码与访问密码</h3>
          <ul>
            <li><strong>后缀密码</strong>：保护这条记录，防止别人覆盖或修改，不是打开短链的密码。</li>
            <li><strong>访问密码</strong>：访客必须先输入密码才能看到内容；验证成功后会记住 7 天，也可以在地址后加 <code>?password=密码</code> 或 <code>?pwd=密码</code>。</li>
            <li>设置访问密码后，转发到目标地址时会自动去掉 <code>password</code>/<code>pwd</code> 参数，其他参数继续保留。</li>
          </ul>
        </article>
        <article class="help-card">
          <h3>4. 有效期与阅后即焚</h3>
          <p>有效期可选永久，也可以填写 1–5270400 分钟；过期后自动失效并清理。<strong>阅后即焚</strong>开启后，第一次成功访问就会删除内容，适合一次性信息。</p>
        </article>
        <article class="help-card">
          <h3>5. 填写内容</h3>
          <p>内容不能为空，短链接类内容如果没写协议时会自动补 <code>http://</code>。HTML 和网页文本、其他类会按你提交的内容展示。</p>
        </article>
        <article class="help-card">
          <h3>6. 生成之后</h3>
          <p>结果区可以打开、复制短链，也会显示二维码；二维码图片手机扫码即可访问，右键图片可以保存。</p>
        </article>
      </div>

      <section class="help-section">
        <h3>API 调用</h3>
        <p>公开接口为 <code>POST ${escapeHtml(apiBase)}</code>，不需要登录。请求体必须是 JSON 对象。</p>
        <div class="help-fields">
          <div class="help-field"><code>longUrl</code><span>必填，对应长链接内容或网址、html源码</span></div>
          <div class="help-field"><code>shortCode</code><span>可选，对应后缀，留空随机</span></div>
          <div class="help-field"><code>password</code><span>可选，对应后缀密码</span></div>
          <div class="help-field"><code>accessPassword</code><span>可选，对应访问密码</span></div>
          <div class="help-field"><code>expiration</code><span>可选，对应有效期(分钟数)；留空永久</span></div>
          <div class="help-field"><code>burn_after_reading</code><span>对应阅后即焚，可填 <code>"true"</code> 或 <code>"false"</code></span></div>
          <div class="help-field"><code>type</code><span>对应功能选项：缩短链接 <code>link</code>  / HTML网页 <code>html</code> / txt文本 <code>text</code> / 网页文本 <code>page</code> / iframe网页 <code>iframe</code></span></div>
        </div>

        <div class="help-tabs" role="tablist" aria-label="API 示例语言">
          <button class="help-tab" id="help-tab-curl" type="button" role="tab" aria-selected="true" aria-controls="help-panel-curl" data-help-tab="curl">curl</button>
          <button class="help-tab" id="help-tab-wget" type="button" role="tab" aria-selected="false" aria-controls="help-panel-wget" data-help-tab="wget">wget</button>
          <button class="help-tab" id="help-tab-js" type="button" role="tab" aria-selected="false" aria-controls="help-panel-js" data-help-tab="js">JavaScript</button>
          <button class="help-tab" id="help-tab-php" type="button" role="tab" aria-selected="false" aria-controls="help-panel-php" data-help-tab="php">PHP</button>
        </div>
        <div class="help-code-panel" id="help-panel-curl" role="tabpanel" aria-labelledby="help-tab-curl" data-help-panel="curl">
          <div class="help-code-box">
            <button class="help-copy" type="button" data-help-copy="help-code-curl">复制</button>
            <pre><code id="help-code-curl">${escapeHtml(curlHelp)}</code></pre>
          </div>
        </div>
        <div class="help-code-panel" id="help-panel-wget" role="tabpanel" aria-labelledby="help-tab-wget" data-help-panel="wget" hidden>
          <div class="help-code-box">
            <button class="help-copy" type="button" data-help-copy="help-code-wget">复制</button>
            <pre><code id="help-code-wget">${escapeHtml(wgetHelp)}</code></pre>
          </div>
        </div>
        <div class="help-code-panel" id="help-panel-js" role="tabpanel" aria-labelledby="help-tab-js" data-help-panel="js" hidden>
          <div class="help-code-box">
            <button class="help-copy" type="button" data-help-copy="help-code-js">复制</button>
            <pre><code id="help-code-js">${escapeHtml(jsHelp)}</code></pre>
          </div>
        </div>
        <div class="help-code-panel" id="help-panel-php" role="tabpanel" aria-labelledby="help-tab-php" data-help-panel="php" hidden>
          <div class="help-code-box">
            <button class="help-copy" type="button" data-help-copy="help-code-php">复制</button>
            <pre><code id="help-code-php">${escapeHtml(phpHelp)}</code></pre>
          </div>
        </div>
      </section>

      <section class="help-section help-response">
        <h3>响应示例</h3>
        <p>成功时返回 JSON，包含短链和原项目兼容字段 <code>URL_NAME</code>：</p>
        <div class="help-code-box">
          <pre><code>${escapeHtml(helpResponse)}</code></pre>
        </div>
        <p>校验失败时不会创建记录，例如内容为空：</p>
        <div class="help-code-box">
          <pre><code>${escapeHtml(helpError)}</code></pre>
        </div>
        <div class="help-note">其中命令里的变量 <code>IPadd</code>、<code>hz</code>、<code>mm</code> 里的值分别对应目标地址、后缀和密码，根据实际内容替换。</div>
      </section>
    </div>
  </div>
</dialog>

<dialog class="help-dialog history-dialog" id="history-dialog" aria-labelledby="history-title">
  <div class="help-shell">
    <div class="help-head">
      <div>
        <h2 id="history-title">历史记录</h2>
        <p>本机最近 40 条生成记录，点击卡片可重新填入</p>
      </div>
      <button class="help-close" type="button" data-history-close aria-label="关闭历史记录" title="关闭">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
    </div>
    <div class="help-scroll history-scroll">
      <p class="history-note">当前的生成记录只保存在当前浏览器。</p>
      <div class="history-list" id="history-list"></div>
      <div class="history-empty" id="history-empty" hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 12a8.8 8.8 0 1 0 2.8-6.4"/><path d="M3.2 4.3v4.9H8"/><path d="M12 7.2v5.1l3.2 2"/></svg>
        <strong>暂无历史记录</strong>
        <span>成功生成一条短链后，会自动出现在这里</span>
      </div>
    </div>
  </div>
</dialog>

<script>
(function () {
  'use strict';
  var form = document.getElementById('create-form');
  var submitBtn = document.getElementById('submit');
  var overlay = document.getElementById('loading-overlay');
  var loadingHint = document.getElementById('loading-hint');
  var toastEl = document.getElementById('toast');
  var busy = false;
  var cooldown = 0;

  function showToast(message, type) {
    toastEl.textContent = message;
    toastEl.className = 'show ' + (type || '');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () { toastEl.className = ''; }, 3600);
  }

  function setLoading(on) {
    overlay.classList.toggle('show', on);
    overlay.setAttribute('aria-hidden', on ? 'false' : 'true');
    document.body.style.overflow = on ? 'hidden' : '';
    if (on) {
      loadingHint.textContent = '';
      clearTimeout(setLoading._timer);
      setLoading._timer = setTimeout(function () {
        if (overlay.classList.contains('show')) loadingHint.textContent = '网络似乎不太顺畅，请求超过 15 秒会自动结束';
      }, 8000);
    } else {
      clearTimeout(setLoading._timer);
    }
  }

  var helpDialog = document.getElementById('help-dialog');
  var helpToggle = document.getElementById('help-toggle');
  var helpTabs = helpDialog ? helpDialog.querySelectorAll('[data-help-tab]') : [];
  var helpPanels = helpDialog ? helpDialog.querySelectorAll('[data-help-panel]') : [];

  function setHelpTab(name, focusTab) {
    Array.prototype.forEach.call(helpTabs, function (tab) {
      var active = tab.getAttribute('data-help-tab') === name;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.tabIndex = active ? 0 : -1;
      if (active && focusTab) tab.focus();
    });
    Array.prototype.forEach.call(helpPanels, function (panel) {
      panel.hidden = panel.getAttribute('data-help-panel') !== name;
    });
  }

  function closeHelp() {
    if (!helpDialog || !helpDialog.open) return;
    if (typeof helpDialog.close === 'function') {
      helpDialog.close();
    } else {
      // 极旧浏览器没有 dialog.close 时也要恢复页面滚动和焦点
      helpDialog.removeAttribute('open');
      document.body.style.overflow = '';
      helpToggle.focus();
    }
  }

  if (helpDialog && helpToggle) {
    helpToggle.addEventListener('click', function () {
      if (helpDialog.open) return;
      if (typeof helpDialog.showModal === 'function') helpDialog.showModal();
      else helpDialog.setAttribute('open', '');
      document.body.style.overflow = 'hidden';
      var helpScroll = helpDialog.querySelector('.help-scroll');
      if (helpScroll) helpScroll.scrollTop = 0;
      setHelpTab('curl');
    });
    helpDialog.addEventListener('close', function () {
      document.body.style.overflow = '';
      helpToggle.focus();
    });
    helpDialog.addEventListener('click', function (event) {
      if (event.target === helpDialog) closeHelp();
    });
    Array.prototype.forEach.call(helpDialog.querySelectorAll('[data-help-close]'), function (button) {
      button.addEventListener('click', closeHelp);
    });
    Array.prototype.forEach.call(helpTabs, function (tab) {
      tab.addEventListener('click', function () {
        setHelpTab(tab.getAttribute('data-help-tab'));
      });
      tab.addEventListener('keydown', function (event) {
        var keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
        if (keys.indexOf(event.key) === -1) return;
        event.preventDefault();
        var index = Array.prototype.indexOf.call(helpTabs, tab);
        if (event.key === 'Home') index = 0;
        else if (event.key === 'End') index = helpTabs.length - 1;
        else index = (index + (event.key === 'ArrowRight' ? 1 : -1) + helpTabs.length) % helpTabs.length;
        setHelpTab(helpTabs[index].getAttribute('data-help-tab'), true);
      });
    });
    helpDialog.addEventListener('click', function (event) {
      var button = event.target.closest('[data-help-copy]');
      if (!button) return;
      var code = document.getElementById(button.getAttribute('data-help-copy'));
      if (!code) return;
      var text = code.textContent;
      var done = function () {
        var label = button.textContent;
        button.textContent = '已复制';
        setTimeout(function () { button.textContent = label; }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {
          if (fallbackCopy(text)) done();
        });
      } else if (fallbackCopy(text)) {
        done();
      }
    });
  }

  var historyDialog = document.getElementById('history-dialog');
  var historyToggle = document.getElementById('history-toggle');
  var historyList = document.getElementById('history-list');
  var historyEmpty = document.getElementById('history-empty');
  var historyCount = document.getElementById('history-count');
  var HISTORY_KEY = 'su_home_history_v1';
  var HISTORY_LIMIT = 40;
  var historyRecords = [];
  var historyTypeNames = { link: '缩短链接', html: 'HTML网页', text: 'txt文本', page: '网页文本', iframe: 'iframe网页' };

  function historyEscape(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      if (ch === '&') return '&amp;';
      if (ch === '<') return '&lt;';
      if (ch === '>') return '&gt;';
      if (ch === '"') return '&quot;';
      return '&#39;';
    });
  }

  function historyBeijingParts(ts) {
    var date = new Date(Number(ts));
    if (isNaN(date.getTime())) date = new Date();
    // 记录按北京时间分日期，和站内其他时间保持一致
    date = new Date(date.getTime() + 8 * 60 * 60 * 1000);
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
    };
  }

  function historyTwo(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function historyDayKey(parts) {
    return parts.year + '-' + historyTwo(parts.month) + '-' + historyTwo(parts.day);
  }

  function historyDayLabel(parts) {
    var today = historyBeijingParts(Date.now());
    var yesterday = historyBeijingParts(Date.now() - 86400000);
    var shortLabel = parts.month + '月' + parts.day + '日';
    if (historyDayKey(parts) === historyDayKey(today)) return '今天 · ' + shortLabel;
    if (historyDayKey(parts) === historyDayKey(yesterday)) return '昨天 · ' + shortLabel;
    return parts.year + '年' + parts.month + '月' + parts.day + '日';
  }

  function historyTimeLabel(parts) {
    return historyTwo(parts.hour) + ':' + historyTwo(parts.minute);
  }

  function normalizeHistoryRecord(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var shortCode = String(raw.shortCode == null ? '' : raw.shortCode).trim();
    if (!shortCode) return null;
    var type = String(raw.type || 'link');
    if (!Object.prototype.hasOwnProperty.call(historyTypeNames, type)) type = 'link';
    var createdAt = Number(raw.createdAt);
    if (!isFinite(createdAt) || createdAt <= 0) createdAt = Date.now();
    return {
      shortCode: shortCode,
      shortUrl: String(raw.shortUrl == null ? '' : raw.shortUrl),
      type: type,
      content: String(raw.content == null ? '' : raw.content),
      password: String(raw.password == null ? '' : raw.password),
      accessPassword: String(raw.accessPassword == null ? '' : raw.accessPassword),
      expiration: String(raw.expiration == null ? '' : raw.expiration),
      burnAfterReading: raw.burnAfterReading === true || raw.burnAfterReading === 'true' ? 'true' : 'false',
      createdAt: createdAt,
    };
  }

  function sameHistoryRecord(left, right) {
    return left.type === right.type
      && left.shortCode === right.shortCode
      && left.password === right.password
      && left.accessPassword === right.accessPassword
      && left.expiration === right.expiration
      && left.burnAfterReading === right.burnAfterReading
      && left.content === right.content;
  }

  function loadHistoryRecords() {
    var text = '';
    try {
      text = localStorage.getItem(HISTORY_KEY) || '';
    } catch (error) {
      return [];
    }
    if (!text) return [];
    var parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      return [];
    }
    if (!Array.isArray(parsed)) return [];
    var records = [];
    for (var i = 0; i < parsed.length; i++) {
      var record = normalizeHistoryRecord(parsed[i]);
      if (record) records.push(record);
    }
    records.sort(function (left, right) { return right.createdAt - left.createdAt; });
    var unique = [];
    for (var j = 0; j < records.length; j++) {
      var duplicate = false;
      for (var k = 0; k < unique.length; k++) {
        if (sameHistoryRecord(unique[k], records[j])) { duplicate = true; break; }
      }
      if (!duplicate) unique.push(records[j]);
      if (unique.length >= HISTORY_LIMIT) break;
    }
    return unique;
  }

  function persistHistoryRecords() {
    var payload;
    try {
      payload = JSON.stringify(historyRecords);
    } catch (error) {
      return false;
    }
    try {
      localStorage.setItem(HISTORY_KEY, payload);
      return true;
    } catch (error) {
      // localStorage 通常只有 5MB；超限时从最旧记录开始丢弃，保证最新记录尽量能保存
    }
    while (historyRecords.length > 1) {
      historyRecords.pop();
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(historyRecords));
        return true;
      } catch (error) {
        // 继续尝试更小的集合
      }
    }
    return false;
  }

  function refreshHistoryBadge() {
    if (!historyToggle || !historyCount) return;
    var count = historyRecords.length;
    historyCount.hidden = !count;
    historyCount.textContent = count ? String(count) : '';
    var label = count ? '历史记录（共 ' + count + ' 条）' : '历史记录';
    historyToggle.title = label;
    historyToggle.setAttribute('aria-label', label);
  }

  function rememberHistory(record) {
    for (var i = 0; i < historyRecords.length; i++) {
      if (sameHistoryRecord(historyRecords[i], record)) return false;
    }
    historyRecords.unshift(record);
    if (historyRecords.length > HISTORY_LIMIT) historyRecords.length = HISTORY_LIMIT;
    persistHistoryRecords();
    refreshHistoryBadge();
    if (historyDialog && historyDialog.open) renderHistory();
    return true;
  }

  function historyExpirationLabel(value) {
    if (!value) return '永久有效';
    var select = document.getElementById('expiration');
    if (select) {
      for (var i = 0; i < select.options.length; i++) {
        if (select.options[i].value === value && value !== 'custom') return select.options[i].textContent;
      }
    }
    return value + ' 分钟';
  }

  function historyCardHtml(record, index) {
    var parts = historyBeijingParts(record.createdAt);
    var content = String(record.content || '').replace(/\\s+/g, ' ').trim();
    var meta = '<span class="history-badge type">' + historyEscape(historyTypeNames[record.type] || record.type) + '</span>';
    meta += '<span class="history-badge">' + historyEscape(historyExpirationLabel(record.expiration)) + '</span>';
    if (record.password) meta += '<span class="history-badge pwd">后缀密码</span>';
    if (record.accessPassword) meta += '<span class="history-badge pwd">访问密码</span>';
    if (record.burnAfterReading === 'true') meta += '<span class="history-badge burn">阅后即焚</span>';
    var title = record.shortUrl ? '填入 ' + record.shortUrl : '填入这条历史记录';
    return '<button type="button" class="history-card" data-history-index="' + index + '" title="' + historyEscape(title) + '">'
      + '<div class="history-card-top"><span class="history-code">' + historyEscape(record.shortCode) + '</span>'
      + '<span class="history-time">' + historyTimeLabel(parts) + '</span></div>'
      + '<div class="history-content">' + historyEscape(content || '（无内容）') + '</div>'
      + '<div class="history-meta">' + meta + '</div>'
      + '</button>';
  }

  function renderHistory() {
    if (!historyList || !historyEmpty) return;
    if (!historyRecords.length) {
      historyList.innerHTML = '';
      historyList.hidden = true;
      historyEmpty.hidden = false;
      return;
    }
    historyList.hidden = false;
    historyEmpty.hidden = true;
    var html = '';
    var currentKey = '';
    for (var i = 0; i < historyRecords.length; i++) {
      var parts = historyBeijingParts(historyRecords[i].createdAt);
      var key = historyDayKey(parts);
      if (key !== currentKey) {
        if (currentKey) html += '</div></section>';
        html += '<section class="history-group"><h3 class="history-date">' + historyEscape(historyDayLabel(parts)) + '</h3><div class="history-cards">';
        currentKey = key;
      }
      html += historyCardHtml(historyRecords[i], i);
    }
    if (currentKey) html += '</div></section>';
    historyList.innerHTML = html;
  }

  function openHistoryDialog() {
    if (!historyDialog || !historyToggle || historyDialog.open) return;
    renderHistory();
    if (typeof historyDialog.showModal === 'function') historyDialog.showModal();
    else historyDialog.setAttribute('open', '');
    document.body.style.overflow = 'hidden';
    var scroll = historyDialog.querySelector('.history-scroll');
    if (scroll) scroll.scrollTop = 0;
  }

  function closeHistoryDialog() {
    if (!historyDialog || !historyDialog.open) return;
    if (typeof historyDialog.close === 'function') {
      historyDialog.close();
    } else {
      historyDialog.removeAttribute('open');
      document.body.style.overflow = '';
      if (historyToggle) historyToggle.focus();
    }
  }

  function selectHasValue(select, value) {
    if (!select) return false;
    for (var i = 0; i < select.options.length; i++) {
      if (select.options[i].value === value) return true;
    }
    return false;
  }

  function setSelectValue(select, value) {
    if (!select) return;
    select.value = selectHasValue(select, value) ? value : (select.options[0] ? select.options[0].value : '');
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function fillHistoryRecord(record) {
    if (!record) return;
    if (!selectHasValue(typeSelect, record.type)) record.type = 'link';
    setSelectValue(typeSelect, record.type);
    shortCodeInput.value = record.shortCode;
    passwordInput.value = record.password || '';
    accessPasswordInput.value = record.accessPassword || '';
    userInput.value = record.content || '';

    var expiration = String(record.expiration || '');
    if (expiration && (!selectHasValue(expirationSelect, expiration) || expiration === 'custom')) {
      setSelectValue(expirationSelect, 'custom');
      expirationCustom.value = expiration;
      expirationCustom.disabled = false;
      expirationCustom.style.display = '';
    } else {
      setSelectValue(expirationSelect, expiration);
      expirationCustom.value = '';
    }
    setSelectValue(document.getElementById('burn_after_reading'), record.burnAfterReading === 'true' ? 'true' : 'false');

    validateShortCode();
    validatePassword();
    validateAccessPassword();
    validateContent();
    validateCustomExpiration();

    var result = document.getElementById('result');
    if (result) result.hidden = true;
    var qrBox = document.getElementById('qrBox');
    if (qrBox) qrBox.hidden = true;
    var qrImage = document.getElementById('qrImage');
    if (qrImage) qrImage.removeAttribute('src');

    closeHistoryDialog();
    var inputContainer = document.getElementById('input-container');
    if (inputContainer && inputContainer.scrollIntoView) {
      inputContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    showToast('已填入历史记录：' + record.shortCode, 'success');
  }

  function makeHistoryRecord(fields, data) {
    var shortCode = String((data && data.URL_NAME) || fields.shortCode || '').trim();
    if (!shortCode && data && data.short_url) {
      try {
        var pathPart = new URL(data.short_url).pathname.split('/').filter(Boolean)[0] || '';
        shortCode = decodeURIComponent(pathPart);
      } catch (error) {
        shortCode = '';
      }
    }
    if (!shortCode) return null;
    return {
      shortCode: shortCode,
      shortUrl: String((data && data.short_url) || ''),
      type: fields.type,
      content: fields.content,
      password: fields.password || '',
      accessPassword: fields.accessPassword || '',
      expiration: fields.expiration || '',
      burnAfterReading: fields.burnAfterReading === 'true' ? 'true' : 'false',
      createdAt: Date.now(),
    };
  }

  historyRecords = loadHistoryRecords();
  refreshHistoryBadge();
  if (historyDialog && historyToggle) {
    historyToggle.addEventListener('click', openHistoryDialog);
    historyDialog.addEventListener('close', function () {
      document.body.style.overflow = '';
      historyToggle.focus();
    });
    historyDialog.addEventListener('click', function (event) {
      if (event.target === historyDialog) closeHistoryDialog();
    });
    Array.prototype.forEach.call(historyDialog.querySelectorAll('[data-history-close]'), function (button) {
      button.addEventListener('click', closeHistoryDialog);
    });
    if (historyList) {
      historyList.addEventListener('click', function (event) {
        var card = event.target.closest('[data-history-index]');
        if (!card) return;
        var index = Number(card.getAttribute('data-history-index'));
        var record = historyRecords[index];
        if (record) fillHistoryRecord(record);
      });
    }
  }

  function setFieldError(input, errorId, message) {
    var errorEl = document.getElementById(errorId);
    if (errorEl) errorEl.textContent = message || '';
    var group = input.closest('.input-group');
    if (group) group.classList.toggle('invalid', !!message);
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    return !message;
  }

  function validateLength(input, errorId, options) {
    var raw = input.value;
    var value = options.trim ? raw.trim() : raw;
    var message = '';
    if (options.required && !value) {
      message = options.requiredMessage || '请填写内容';
    } else if (value && value.length < options.min) {
      message = options.label + '至少 ' + options.min + ' 位';
    } else if (value.length > options.max) {
      message = options.label + '不能超过 ' + options.max + ' 位';
    }
    return setFieldError(input, errorId, message);
  }

  var shortCodeInput = document.getElementById('shortCode');
  var passwordInput = document.getElementById('password');
  var accessPasswordInput = document.getElementById('accessPassword');
  var userInput = document.getElementById('userInput');
  var expirationCustom = document.getElementById('expirationCustom');
  var expirationSelect = document.getElementById('expiration');

  function validateShortCode() {
    return validateLength(shortCodeInput, 'shortCode-error', { min: 1, max: 120, label: '后缀', trim: true });
  }
  function validatePassword() {
    return validateLength(passwordInput, 'password-error', { min: 4, max: 120, label: '后缀密码' });
  }
  function validateAccessPassword() {
    return validateLength(accessPasswordInput, 'accessPassword-error', { min: 4, max: 200, label: '访问密码' });
  }
  function validateContent() {
    return validateLength(userInput, 'userInput-error', {
      min: 1,
      max: 100000,
      label: '内容',
      trim: true,
      required: true,
      requiredMessage: '请输入内容',
    });
  }
  function validateCustomExpiration() {
    if (expirationSelect.value !== 'custom') return setFieldError(expirationCustom, 'expirationCustom-error', '');
    var value = expirationCustom.value.trim();
    var message = '';
    if (!/^\\d+$/.test(value)) {
      message = '请输入 1–5270400 之间的整数分钟数';
    } else {
      var minutes = Number(value);
      if (minutes < 1 || minutes > 5270400) message = '请输入 1–5270400 之间的整数分钟数';
    }
    return setFieldError(expirationCustom, 'expirationCustom-error', message);
  }

  function bindField(input, validator) {
    input.addEventListener('input', validator);
    input.addEventListener('blur', validator);
  }

  bindField(shortCodeInput, validateShortCode);
  bindField(passwordInput, validatePassword);
  bindField(accessPasswordInput, validateAccessPassword);
  bindField(userInput, validateContent);
  bindField(expirationCustom, validateCustomExpiration);
  expirationSelect.addEventListener('change', validateCustomExpiration);

  function validateForm() {
    var checks = [
      [shortCodeInput, validateShortCode],
      [passwordInput, validatePassword],
      [accessPasswordInput, validateAccessPassword],
      [userInput, validateContent],
      [expirationCustom, validateCustomExpiration],
    ];
    for (var i = 0; i < checks.length; i++) {
      if (!checks[i][1]()) {
        checks[i][0].focus();
        return false;
      }
    }
    return true;
  }

  var selectControls = [];

  function closeAllSelects(except) {
    selectControls.forEach(function (control) {
      if (control !== except) control.close();
    });
  }

  // 把原生 select 包装成自定义下拉，保留原生节点作为取值来源，避免改动提交逻辑
  function initSelect(select) {
    if (!select || select.getAttribute('data-customized') === '1') return null;
    select.setAttribute('data-customized', '1');
    select.classList.add('native-select');
    select.setAttribute('tabindex', '-1');

    var wrapper = document.createElement('div');
    wrapper.className = 'custom-select';
    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select);

    var group = wrapper.closest('.input-group');
    var groupLabel = group ? group.querySelector('.input-group-text') : null;
    var groupText = groupLabel ? groupLabel.textContent.replace(/\\s+/g, '') : '';
    if (groupLabel) {
      // 原来点击 label 会聚焦原生 select，现在改为打开自定义下拉
      groupLabel.style.cursor = 'pointer';
      groupLabel.addEventListener('click', function () {
        trigger.focus();
        open();
      });
    }

    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'custom-select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', groupText || '选择选项');
    trigger.innerHTML = '<span class="custom-select-value"></span>' +
      '<svg class="custom-select-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7.5l5 5 5-5"/></svg>';

    var menu = document.createElement('div');
    menu.className = 'custom-select-menu';
    menu.setAttribute('role', 'listbox');
    menu.setAttribute('aria-label', groupText || '选项');

    var valueEl = trigger.querySelector('.custom-select-value');
    var optionEls = [];
    var activeIndex = 0;

    Array.prototype.forEach.call(select.options, function (option, index) {
      var item = document.createElement('button');
      item.type = 'button';
      item.className = 'custom-select-option';
      item.setAttribute('role', 'option');
      item.setAttribute('data-value', option.value);
      item.tabIndex = -1;

      var text = document.createElement('span');
      text.className = 'custom-select-option-text';
      var label = document.createElement('span');
      label.textContent = option.textContent;
      text.appendChild(label);
      if (option.getAttribute('data-tooltip')) {
        var desc = document.createElement('span');
        desc.className = 'custom-select-desc';
        desc.textContent = option.getAttribute('data-tooltip');
        text.appendChild(desc);
      }

      var check = document.createElement('span');
      check.className = 'custom-select-check';
      check.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg>';

      item.appendChild(text);
      item.appendChild(check);
      item.addEventListener('click', function () { choose(index); });
      optionEls.push(item);
      menu.appendChild(item);
    });

    wrapper.appendChild(trigger);
    wrapper.appendChild(menu);

    function sync() {
      var current = select.selectedIndex >= 0 ? select.options[select.selectedIndex] : null;
      valueEl.textContent = current ? current.textContent : '';
      optionEls.forEach(function (item, index) {
        var selected = index === select.selectedIndex;
        item.classList.toggle('selected', selected);
        item.setAttribute('aria-selected', selected ? 'true' : 'false');
      });
    }

    function paintActive() {
      optionEls.forEach(function (item, index) {
        item.classList.toggle('active', index === activeIndex);
      });
      if (optionEls[activeIndex] && optionEls[activeIndex].scrollIntoView) {
        optionEls[activeIndex].scrollIntoView({ block: 'nearest' });
      }
    }

    function open() {
      closeAllSelects(control);
      activeIndex = select.selectedIndex >= 0 ? select.selectedIndex : 0;
      paintActive();
      wrapper.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
      wrapper.classList.remove('up');
      // 按上下可用空间决定展开方向与最大高度，避免移动端菜单超出屏幕
      var triggerRect = trigger.getBoundingClientRect();
      var maxMenu = Math.min(window.innerHeight * 0.55, 272);
      var below = window.innerHeight - triggerRect.bottom - 16;
      var above = triggerRect.top - 16;
      if (above > below && below < maxMenu) {
        wrapper.classList.add('up');
        menu.style.maxHeight = Math.max(96, Math.min(above, maxMenu)) + 'px';
      } else {
        menu.style.maxHeight = Math.max(96, Math.min(below, maxMenu)) + 'px';
      }
    }

    function close() {
      wrapper.classList.remove('open', 'up');
      trigger.setAttribute('aria-expanded', 'false');
    }

    function choose(index) {
      select.selectedIndex = index;
      sync();
      close();
      trigger.focus();
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }

    trigger.addEventListener('click', function () {
      if (wrapper.classList.contains('open')) close(); else open();
    });

    trigger.addEventListener('keydown', function (event) {
      var key = event.key;
      var isOpen = wrapper.classList.contains('open');
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        if (!isOpen) { open(); return; }
        activeIndex = key === 'ArrowDown'
          ? Math.min(activeIndex + 1, optionEls.length - 1)
          : Math.max(activeIndex - 1, 0);
        paintActive();
      } else if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
        event.preventDefault();
        if (isOpen) choose(activeIndex); else open();
      } else if (key === 'Escape') {
        if (isOpen) { event.preventDefault(); close(); }
      } else if (key === 'Home' && isOpen) {
        event.preventDefault();
        activeIndex = 0;
        paintActive();
      } else if (key === 'End' && isOpen) {
        event.preventDefault();
        activeIndex = optionEls.length - 1;
        paintActive();
      } else if (key === 'Tab' && isOpen) {
        close();
      }
    });

    document.addEventListener('pointerdown', function (event) {
      if (!wrapper.contains(event.target)) close();
    });

    select.addEventListener('change', sync);

    var control = { trigger: trigger, close: close, open: open, wrapper: wrapper };
    selectControls.push(control);
    sync();
    return control;
  }

  var typeSelect = document.getElementById('type');
  var typeControl = initSelect(typeSelect);
  initSelect(document.getElementById('expiration'));
  initSelect(document.getElementById('burn_after_reading'));

  document.getElementById('expiration').addEventListener('change', function () {
    var custom = document.getElementById('expirationCustom');
    var isCustom = this.value === 'custom';
    custom.style.display = isCustom ? '' : 'none';
    custom.disabled = !isCustom;
    if (!isCustom) custom.value = '';
    if (isCustom) custom.focus();
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (busy || Date.now() < cooldown) return;
    if (!validateForm()) {
      showToast('请检查输入内容', 'error');
      return;
    }
    var userInput = document.getElementById('userInput').value;
    var shortCode = document.getElementById('shortCode').value.trim();
    var password = document.getElementById('password').value;
    var accessPassword = document.getElementById('accessPassword').value;
    var type = document.getElementById('type').value;
    var expirationSelect = document.getElementById('expiration');
    var expirationCustom = document.getElementById('expirationCustom');
    var burnAfterReading = document.getElementById('burn_after_reading').value;
    var expiration = expirationSelect.value === 'custom' ? expirationCustom.value.trim() : expirationSelect.value;

    document.getElementById('result').hidden = true;
    document.getElementById('qrBox').hidden = true;
    document.getElementById('qrImage').removeAttribute('src');
    busy = true;
    submitBtn.disabled = true;
    submitBtn.textContent = '生成中...';
    setLoading(true);

    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 15000);
    fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        longUrl: userInput,
        shortCode: shortCode,
        password: password,
        accessPassword: accessPassword,
        expiration: expiration,
        burn_after_reading: burnAfterReading,
        type: type
      })
    }).then(function (response) {
      return response.json().catch(function () { return { error: '服务器返回了无法解析的数据' }; })
        .then(function (data) {
          if (!response.ok || data.error) throw new Error(data.error || ('生成失败（HTTP ' + response.status + '）'));
          return data;
        });
    }).then(function (data) {
      document.getElementById('shortUrl').textContent = data.short_url;
      var qrImage = document.getElementById('qrImage');
      var qrBox = document.getElementById('qrBox');
      qrImage.onerror = function () { qrBox.hidden = true; };
      qrImage.src = '/qr.svg?text=' + encodeURIComponent(data.short_url);
      qrBox.hidden = false;
      var result = document.getElementById('result');
      result.hidden = false;
      result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      var historyRecord = makeHistoryRecord({
        shortCode: shortCode,
        type: type,
        content: userInput,
        password: password,
        accessPassword: accessPassword,
        expiration: expiration,
        burnAfterReading: burnAfterReading
      }, data);
      if (historyRecord) rememberHistory(historyRecord);
      showToast('生成成功', 'success');
    }).catch(function (error) {
      var message = error && error.name === 'AbortError' ? '请求超时，请检查网络后重试' : (error.message || '网络异常，请稍后重试');
      showToast(message, 'error');
    }).finally(function () {
      clearTimeout(timer);
      setLoading(false);
      busy = false;
      submitBtn.textContent = '生成';
      cooldown = Date.now() + 1500;
      setTimeout(function () { submitBtn.disabled = false; }, 1500);
    });
  });

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(area);
    return ok;
  }

  window.copyShortUrl = function () {
    var text = document.getElementById('shortUrl').textContent;
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(function () { showToast('短链接已复制到剪贴板', 'success'); })
        .catch(function () { showToast(fallbackCopy(text) ? '短链接已复制到剪贴板' : '复制失败，请手动选择复制', 'error'); });
    } else {
      showToast(fallbackCopy(text) ? '短链接已复制到剪贴板' : '复制失败，请手动选择复制', 'error');
    }
  };

  window.openShortUrl = function () {
    var text = document.getElementById('shortUrl').textContent;
    if (text) window.open(text, '_blank', 'noopener');
  };

  // 类型下拉气泡提示（原生 select 已隐藏，改绑自定义触发按钮）
  var tooltip = document.getElementById('typeTooltip');
  var typeTrigger = typeControl ? typeControl.trigger : typeSelect;
  function showTypeTip() {
    var option = typeSelect.options[typeSelect.selectedIndex];
    var text = option && option.getAttribute('data-tooltip');
    if (!text) return;
    tooltip.textContent = text;
    tooltip.classList.add('show');
  }
  function hideTypeTip() { tooltip.classList.remove('show'); }
  typeTrigger.addEventListener('mouseenter', showTypeTip);
  typeTrigger.addEventListener('mouseleave', hideTypeTip);
  typeSelect.addEventListener('change', function () {
    showTypeTip();
    setTimeout(hideTypeTip, 2200);
  });
  typeTrigger.addEventListener('focus', showTypeTip);
  typeTrigger.addEventListener('blur', hideTypeTip);

  // 密码输入框固定明文显示，避免移动端聚焦时反复切换输入类型

  // 点击飘字（保留原版彩蛋效果）
  var phraseIndex = 0;
  var phrases = ['富强', '民主', '文明', '和谐', '自由', '平等', '公正', '法治', '爱国', '敬业', '诚信', '友善'];
  document.addEventListener('click', function (event) {
    if (event.target.closest('#create-form, a, button, input, select, textarea')) return;
    var el = document.createElement('span');
    el.textContent = phrases[phraseIndex];
    phraseIndex = (phraseIndex + 1) % phrases.length;
    document.body.appendChild(el);
    var size = 16;
    var x = event.clientX - size / 2;
    var y = event.clientY - size;
    var opacity = 1;
    var scale = 0.6;
    var color = 'rgb(' + (Math.random() * 255 | 0) + ',' + (Math.random() * 255 | 0) + ',' + (Math.random() * 255 | 0) + ')';
    el.style.cssText = 'position:fixed;pointer-events:none;user-select:none;font-weight:700;z-index:1100;font-size:' + size + 'px;color:' + color + ';left:' + x + 'px;top:' + y + 'px;opacity:1;transform:scale(.6);text-shadow:none;';
    var timer = setInterval(function () {
      opacity -= 0.016;
      if (opacity <= 0) { clearInterval(timer); el.remove(); return; }
      y -= 1;
      scale += 0.002;
      el.style.opacity = opacity;
      el.style.top = y + 'px';
      el.style.transform = 'scale(' + scale + ')';
    }, 15);
  });
}());
</script>
<script>${themeToggleScript()}</script>
</body>
</html>`;
}
