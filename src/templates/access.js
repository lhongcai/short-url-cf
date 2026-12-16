// 访问密码验证页：仅在短链设置了访问密码且尚未验证时展示
import { escapeHtml } from '../utils.js';
import { appHeadMeta } from './meta.js';
import { themeHeadScript, themeToggleMarkup, themeToggleScript } from './theme.js';

export function renderAccess({ siteName, error, action }) {
  const name = escapeHtml(siteName);
  const message = escapeHtml(error || '');
  const formAction = escapeHtml(action || '');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script>${themeHeadScript()}</script>
${appHeadMeta({ siteName })}
<meta name="robots" content="noindex, nofollow">
<title>访问验证 · ${name}</title>
<style>
:root {
  color-scheme: light;
  --text: #0f172a;
  --muted: #64748b;
  --glass: rgba(255, 255, 255, .68);
  --border: rgba(255, 255, 255, .82);
  --field: rgba(255, 255, 255, .78);
  --field-border: rgba(15, 23, 42, .12);
  --accent: #0284c7;
  --accent-2: #4f46e5;
  --danger: #dc2626;
  --hover: rgba(15, 23, 42, .05);
  --shadow: 0 32px 80px rgba(15, 23, 42, .18);
  --toggle-bg: rgba(255, 255, 255, .6);
  --toggle-border: rgba(15, 23, 42, .1);
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --text: #e8eefb;
  --muted: #9aa8c2;
  --glass: rgba(13, 20, 38, .66);
  --border: rgba(148, 163, 184, .18);
  --field: rgba(8, 13, 28, .58);
  --field-border: rgba(148, 163, 184, .22);
  --accent: #38bdf8;
  --accent-2: #818cf8;
  --danger: #fb7185;
  --hover: rgba(148, 163, 184, .1);
  --shadow: 0 40px 90px rgba(0, 0, 0, .62);
  --toggle-bg: rgba(13, 20, 38, .62);
  --toggle-border: rgba(148, 163, 184, .2);
}
* { box-sizing: border-box; }
html, body { min-height: 100%; }
body {
  margin: 0; min-height: 100vh;
  display: flex; align-items: center; justify-content: center;
  padding: 1.25rem;
  color: var(--text);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  background:
    radial-gradient(900px 600px at 12% 10%, rgba(245, 158, 11, .22), transparent 62%),
    radial-gradient(800px 600px at 88% 16%, rgba(79, 70, 229, .2), transparent 60%),
    radial-gradient(900px 700px at 55% 105%, rgba(6, 182, 212, .16), transparent 62%),
    linear-gradient(135deg, #f6f8fd, #eaeefb 55%, #eef0fa);
  background-attachment: fixed;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}
:root[data-theme="dark"] body {
  background:
    radial-gradient(900px 600px at 12% 10%, rgba(245, 158, 11, .22), transparent 62%),
    radial-gradient(800px 600px at 88% 16%, rgba(124, 58, 237, .3), transparent 60%),
    radial-gradient(900px 700px at 55% 105%, rgba(6, 182, 212, .2), transparent 62%),
    linear-gradient(135deg, #060a14, #0b1222 55%, #140c2a);
}
body::before {
  content: ""; position: fixed; inset: 0; pointer-events: none;
  background-image:
    linear-gradient(rgba(15, 23, 42, .035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(15, 23, 42, .035) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: radial-gradient(circle at 50% 40%, #000 10%, transparent 78%);
}
:root[data-theme="dark"] body::before {
  background-image:
    linear-gradient(rgba(255, 255, 255, .035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, .035) 1px, transparent 1px);
}
.card {
  position: relative; width: min(26rem, 100%);
  padding: 2rem 1.75rem 1.6rem;
  border-radius: 1.6rem;
  background: var(--glass);
  border: 1px solid var(--border);
  box-shadow: var(--shadow), inset 0 1px 0 rgba(255, 255, 255, .35);
  backdrop-filter: blur(26px) saturate(160%);
  -webkit-backdrop-filter: blur(26px) saturate(160%);
  animation: enter .5s cubic-bezier(.22, 1, .36, 1) both;
}
@keyframes enter { from { opacity: 0; transform: translateY(16px) scale(.98); } to { opacity: 1; transform: none; } }
.brand { display: flex; align-items: center; gap: .7rem; margin-bottom: 1.4rem; padding-right: 2.4rem; }
.logo {
  width: 2.9rem; height: 2.9rem; border-radius: .9rem; flex: none;
  display: grid; place-items: center; color: #0b1020;
  background: linear-gradient(135deg, #38bdf8, #6366f1);
  box-shadow: 0 .5rem 1.4rem rgba(56, 189, 248, .35);
}
.logo svg { width: 1.55rem; height: 1.55rem; }
.brand h1 { margin: 0; font-size: 1.06rem; font-weight: 700; letter-spacing: .02em; }
.brand p { margin: .18rem 0 0; color: var(--muted); font-size: .78rem; letter-spacing: .04em; }
.theme-toggle {
  position: absolute; top: .9rem; right: .9rem;
  width: 2.25rem; height: 2.25rem; display: grid; place-items: center;
  border-radius: .7rem; border: 1px solid var(--toggle-border);
  background: var(--toggle-bg); color: var(--muted); cursor: pointer;
  transition: color .2s ease, background .2s ease, transform .16s ease;
}
.theme-toggle:hover { color: var(--text); background: var(--hover); transform: translateY(-1px); }
.theme-toggle:active { transform: scale(.93); }
.theme-toggle svg { width: 1.1rem; height: 1.1rem; }
.theme-sun { display: none; }
:root[data-theme="dark"] .theme-sun { display: block; }
:root[data-theme="dark"] .theme-moon { display: none; }
.field { margin-bottom: 1rem; }
.field label { display: block; margin-bottom: .45rem; font-size: .82rem; color: var(--muted); font-weight: 600; }
.field input {
  width: 100%; height: 2.9rem; padding: 0 .9rem;
  border-radius: .8rem; border: 1px solid var(--field-border);
  background: var(--field); color: var(--text); font-size: 1rem;
  outline: none; transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
  font-family: inherit;
}
.field input:focus { border-color: var(--accent); box-shadow: 0 0 0 .22rem rgba(56, 189, 248, .22); }
.submit {
  width: 100%; height: 2.95rem; margin-top: .35rem;
  border: 0; border-radius: .85rem; cursor: pointer;
  color: #fff; font-size: 1rem; font-weight: 700; letter-spacing: .12em;
  background: linear-gradient(135deg, #0284c7, #4f46e5);
  box-shadow: 0 .75rem 1.6rem rgba(2, 132, 199, .3);
  transition: transform .15s ease, filter .2s ease, box-shadow .2s ease, opacity .2s ease;
}
.submit:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.08); box-shadow: 0 .9rem 1.9rem rgba(2, 132, 199, .4); }
.submit:active:not(:disabled) { transform: scale(.985); }
.submit:disabled { opacity: .6; cursor: not-allowed; filter: grayscale(.25); }
.error {
  display: ${message ? 'flex' : 'none'};
  align-items: center; gap: .5rem;
  margin-bottom: 1rem; padding: .62rem .8rem; border-radius: .7rem;
  background: rgba(220, 38, 38, .12); border: 1px solid rgba(220, 38, 38, .28);
  color: var(--danger); font-size: .84rem; line-height: 1.45;
}
.error svg { width: 1rem; height: 1rem; flex: none; }
.hint { margin-top: 1rem; text-align: center; color: var(--muted); font-size: .74rem; line-height: 1.6; }
::selection { background: rgba(56, 189, 248, .35); color: inherit; }
@media (max-width: 480px) {
  body { padding: .9rem; align-items: flex-start; }
  .card { margin-top: 8vh; padding: 1.5rem 1.15rem 1.25rem; border-radius: 1.35rem; }
  .field input { font-size: 16px; }
  .brand h1 { font-size: 1rem; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
/* 触屏设备统一 16px，避免 iOS/WebView 聚焦输入框时自动放大页面 */
@media (pointer: coarse) {
  input, select, textarea { font-size: 16px !important; }
}
</style>
</head>
<body>
<main class="card" aria-labelledby="access-title">
  ${themeToggleMarkup()}
  <div class="brand">
    <span class="logo" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><path d="M12 14.5v2"/></svg>
    </span>
    <div>
      <h1 id="access-title">${name} · 访问验证</h1>
      <p>该内容已设置访问密码</p>
    </div>
  </div>
  <div class="error" role="alert">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4.5M12 16h.01"/></svg>
    <span>${message}</span>
  </div>
  <form method="post" action="${formAction}" id="access-form" autocomplete="off" aria-describedby="access-hint">
    <input type="hidden" name="access_verify" value="1">
    <div class="field">
      <label for="access-password">访问密码</label>
      <input id="access-password" name="access_password" type="text" required autofocus placeholder="请输入访问密码">
    </div>
    <button class="submit" id="submit" type="submit">查看内容</button>
  </form>
  <p class="hint" id="access-hint">验证成功后将记住 7 天，无需重复输入。</p>
</main>
<script>
(function () {
  var form = document.getElementById('access-form');
  var submit = document.getElementById('submit');
  form.addEventListener('submit', function () {
    if (!form.checkValidity()) return;
    submit.disabled = true;
    submit.textContent = '验证中...';
    setTimeout(function () {
      if (submit.disabled) { submit.disabled = false; submit.textContent = '查看内容'; }
    }, 10000);
  });
}());
</script>
<script>${themeToggleScript()}</script>
</body>
</html>`;
}
