// 后台登录页：与后台控制台同一套液态玻璃风格
import { escapeHtml } from '../utils.js';
import { appHeadMeta } from './meta.js';
import { themeHeadScript, themeToggleMarkup, themeToggleScript } from './theme.js';

export function renderLogin({ siteName, error }) {
  const name = escapeHtml(siteName);
  const message = escapeHtml(error || '');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script>${themeHeadScript()}</script>
${appHeadMeta({ siteName })}
<meta name="robots" content="noindex, nofollow">
<title>登录 · ${name} 控制台</title>
<style>
:root {
  color-scheme: light;
  --text: #0f172a;
  --muted: #64748b;
  --glass: rgba(255, 255, 255, .55);
  --glass-strong: rgba(255, 255, 255, .72);
  --border: rgba(255, 255, 255, .75);
  --field: rgba(255, 255, 255, .7);
  --field-border: rgba(15, 23, 42, .12);
  --accent: #4f46e5;
  --accent-2: #9333ea;
  --danger: #dc2626;
  --shadow: 0 32px 80px rgba(15, 23, 42, .22);
  --toggle-bg: rgba(255, 255, 255, .58);
  --toggle-border: rgba(15, 23, 42, .1);
  --hover: rgba(15, 23, 42, .05);
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --text: #e8eefb;
  --muted: #9aa8c2;
  --glass: rgba(13, 20, 38, .6);
  --glass-strong: rgba(17, 25, 46, .78);
  --border: rgba(148, 163, 184, .18);
  --field: rgba(8, 13, 28, .55);
  --field-border: rgba(148, 163, 184, .22);
  --accent: #818cf8;
  --accent-2: #c084fc;
  --danger: #fb7185;
  --shadow: 0 40px 90px rgba(0, 0, 0, .6);
  --toggle-bg: rgba(13, 20, 38, .62);
  --toggle-border: rgba(148, 163, 184, .2);
  --hover: rgba(148, 163, 184, .1);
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
    radial-gradient(900px 600px at 12% 10%, rgba(245, 158, 11, .35), transparent 62%),
    radial-gradient(800px 600px at 88% 16%, rgba(124, 58, 237, .38), transparent 60%),
    radial-gradient(900px 700px at 55% 105%, rgba(6, 182, 212, .25), transparent 62%),
    linear-gradient(135deg, #070b18, #111a33 55%, #1c1038);
}
body::before {
  content: ""; position: fixed; inset: 0; pointer-events: none;
  background-image:
    linear-gradient(rgba(15,23,42,.035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(15,23,42,.035) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: radial-gradient(circle at 50% 40%, #000 10%, transparent 78%);
}
:root[data-theme="dark"] body::before {
  background-image:
    linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px);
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
.brand { display: flex; align-items: center; gap: .7rem; margin-bottom: 1.5rem; padding-right: 2.4rem; }
.theme-toggle {
  position: absolute; top: .9rem; right: .9rem;
  width: 2.25rem; height: 2.25rem; display: grid; place-items: center;
  border-radius: .7rem; border: 1px solid var(--toggle-border);
  background: var(--toggle-bg); color: var(--muted); cursor: pointer;
  transition: color .2s ease, background .2s ease, transform .16s ease, border-color .2s ease;
}
.theme-toggle:hover { color: var(--text); background: var(--hover); transform: translateY(-1px); }
.theme-toggle:active { transform: scale(.93); }
.theme-toggle svg { width: 1.1rem; height: 1.1rem; }
.theme-sun { display: none; }
:root[data-theme="dark"] .theme-sun { display: block; }
:root[data-theme="dark"] .theme-moon { display: none; }
::selection { background: rgba(56, 189, 248, .35); color: inherit; }
.logo {
  width: 2.9rem; height: 2.9rem; border-radius: .9rem; flex: none;
  display: grid; place-items: center; color: #0b1020;
  background: linear-gradient(135deg, #fbbf24, #f97316);
  box-shadow: 0 .5rem 1.4rem rgba(249, 115, 22, .35);
}
.logo svg { width: 1.6rem; height: 1.6rem; }
.brand h1 { margin: 0; font-size: 1.08rem; font-weight: 700; letter-spacing: .02em; }
.brand p { margin: .18rem 0 0; color: var(--muted); font-size: .78rem; letter-spacing: .08em; }
.field { margin-bottom: 1rem; }
.field label { display: block; margin-bottom: .45rem; font-size: .82rem; color: var(--muted); font-weight: 600; }
.input-wrap { position: relative; }
.field input {
  width: 100%; height: 2.9rem; padding: 0 .9rem 0 2.6rem;
  border-radius: .8rem; border: 1px solid var(--field-border);
  background: var(--field); color: var(--text); font-size: 1rem;
  outline: none; transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
  font-family: inherit;
}
.field input:focus { border-color: var(--accent); box-shadow: 0 0 0 .22rem rgba(99, 102, 241, .18); }
.remember {
  display: flex; align-items: center; gap: .55rem;
  min-height: 2rem; margin: -.15rem 0 .95rem; color: var(--muted); font-size: .8rem;
  cursor: default; user-select: none;
}
.remember input {
  appearance: none; -webkit-appearance: none;
  width: 1.1rem; height: 1.1rem; flex: none;
  display: inline-grid; place-content: center;
  border-radius: .35rem; border: 1px solid var(--field-border);
  background: var(--field); cursor: pointer;
  transition: background .18s ease, border-color .18s ease, box-shadow .18s ease;
}
.remember input::before {
  content: ""; width: .55rem; height: .3rem;
  border-left: 2px solid #fff; border-bottom: 2px solid #fff;
  transform: rotate(-45deg) scale(0); margin-top: -.08rem;
  transition: transform .16s ease;
}
.remember input:checked {
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  border-color: transparent;
  box-shadow: 0 .2rem .55rem rgba(79, 70, 229, .28);
}
.remember input:checked::before { transform: rotate(-45deg) scale(1); }
.remember input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.remember span { line-height: 1.4; }
.input-icon {
  position: absolute; left: .85rem; top: 50%; transform: translateY(-50%);
  width: 1.1rem; height: 1.1rem; color: var(--muted); pointer-events: none;
}
.submit {
  width: 100%; height: 2.95rem; margin-top: .35rem;
  border: 0; border-radius: .85rem; cursor: pointer;
  color: #fff; font-size: 1rem; font-weight: 700; letter-spacing: .16em;
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  box-shadow: 0 .75rem 1.6rem rgba(79, 70, 229, .35);
  transition: transform .15s ease, filter .2s ease, box-shadow .2s ease, opacity .2s ease;
}
.submit:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.07); box-shadow: 0 .9rem 1.9rem rgba(79, 70, 229, .45); }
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
.card.shake { animation: shake .45s ease; }
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-6px); }
  40% { transform: translateX(6px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(4px); }
}
.hint { margin-top: 1rem; text-align: center; color: var(--muted); font-size: .74rem; line-height: 1.6; }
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
<body data-login-error="${message ? '1' : '0'}">
<main class="card${message ? ' shake' : ''}">
  ${themeToggleMarkup()}
  <div class="brand">
    <span class="logo" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M10.5 13.5l3-3"/><path d="M8.5 10.5l-1 1a3.5 3.5 0 0 0 5 5l1-1"/><path d="M15.5 13.5l1-1a3.5 3.5 0 0 0-5-5l-1 1"/></svg>
    </span>
    <div>
      <h1>${name} · 控制台</h1>
      <p>管理员登录</p>
    </div>
  </div>
  <div class="error" role="alert">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4.5M12 16h.01"/></svg>
    <span>${message}</span>
  </div>
  <form method="post" action="/admin-auth" id="login-form" autocomplete="on">
    <div class="field">
      <label for="username">用户名</label>
      <div class="input-wrap">
        <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="3.4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>
        <input id="username" name="username" type="text" autocomplete="username" maxlength="120" required autofocus placeholder="请输入管理员账号">
      </div>
    </div>
    <div class="field">
      <label for="password">密码</label>
      <div class="input-wrap">
        <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4.5" y="10.5" width="15" height="9.5" rx="2.2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>
        <input id="password" name="password" type="password" autocomplete="current-password" maxlength="200" required placeholder="请输入管理员密码">
      </div>
    </div>
    <div class="remember">
      <input id="remember" type="checkbox" value="on" aria-label="记住密码">
      <span>记住密码</span>
    </div>
    <button class="submit" id="submit" type="submit">登 录</button>
  </form>
</main>
<script>
(function () {
  var REMEMBER_KEY = 'su_login_remember';
  var form = document.getElementById('login-form');
  var submit = document.getElementById('submit');
  var username = document.getElementById('username');
  var password = document.getElementById('password');
  var remember = document.getElementById('remember');
  var loginFailed = document.body.getAttribute('data-login-error') === '1';

  function clearRemembered() {
    try { localStorage.removeItem(REMEMBER_KEY); } catch (e) {}
  }

  // 登录失败时清除上次保存的凭证，避免把错误密码继续留在本机
  if (loginFailed) {
    clearRemembered();
  } else {
    try {
      var saved = JSON.parse(localStorage.getItem(REMEMBER_KEY) || 'null');
      if (saved && typeof saved.username === 'string' && typeof saved.password === 'string') {
        username.value = saved.username;
        password.value = saved.password;
        remember.checked = true;
      }
    } catch (e) {
      clearRemembered();
    }
  }

  remember.addEventListener('change', function () {
    if (!this.checked) clearRemembered();
  });

  password.addEventListener('focus', function () { this.type = 'text'; });
  password.addEventListener('blur', function () { this.type = 'password'; });
  form.addEventListener('submit', function (event) {
    if (!form.checkValidity()) return;
    // 浏览器本地记住账号密码；服务端会话仍按 SESSION_TTL_HOURS 过期
    try {
      if (remember.checked && username.value && password.value) {
        localStorage.setItem(REMEMBER_KEY, JSON.stringify({
          username: username.value,
          password: password.value
        }));
      } else {
        clearRemembered();
      }
    } catch (e) {}
    submit.disabled = true;
    submit.textContent = '登录中...';
    // 10 秒未跳转则恢复按钮，避免网络异常时一直卡住
    setTimeout(function () {
      if (submit.disabled) { submit.disabled = false; submit.textContent = '登 录'; }
    }, 10000);
  });
}());
</script>
<script>${themeToggleScript()}</script>
</body>
</html>`;
}
