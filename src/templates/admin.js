// 后台控制台：全新液态玻璃界面（与前台刻意区隔），功能覆盖原 Go 版全部管理能力
import { escapeHtml } from '../utils.js';
import { appHeadMeta } from './meta.js';
import { themeHeadScript, themeToggleMarkup, themeToggleScript } from './theme.js';

export function renderAdmin({ siteName }) {
  const name = escapeHtml(siteName);
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script>${themeHeadScript()}</script>
${appHeadMeta({ siteName })}
<meta name="robots" content="noindex, nofollow">
<title>${name} · 管理控制台</title>
<style>
:root {
  color-scheme: light;
  --text: #0f172a;
  --muted: #64748b;
  --glass: rgba(255, 255, 255, .58);
  --glass-strong: rgba(255, 255, 255, .82);
  --border: rgba(255, 255, 255, .72);
  --border-soft: rgba(15, 23, 42, .06);
  --field: rgba(255, 255, 255, .62);
  --field-border: rgba(15, 23, 42, .1);
  --hover: rgba(15, 23, 42, .045);
  --accent: #4f46e5;
  --accent-2: #9333ea;
  --ok: #059669;
  --warn: #b45309;
  --bad: #dc2626;
  --info: #2563eb;
  --shadow: 0 24px 70px rgba(15, 23, 42, .16);
  --btn-bg: rgba(255, 255, 255, .74);
  --btn-bg-hover: rgba(79, 70, 229, .13);
  --btn-border: rgba(79, 70, 229, .2);
  --btn-glow: rgba(79, 70, 229, .14);
  --btn-glow-hover: rgba(79, 70, 229, .24);
  --thead-bg: rgba(214, 223, 246, .98);
  --thead-hover: #e8edff;
  --table-bg: rgba(236, 241, 252, .72);
  --table-line: rgba(79, 70, 229, .16);
  --zebra: rgba(79, 70, 229, .06);
  --zebra-hover: rgba(79, 70, 229, .13);
  --dialog-head-bg: linear-gradient(110deg, rgba(214, 223, 246, .98), rgba(233, 213, 255, .92));
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --text: #e8eefb;
  --muted: #94a3b8;
  --glass: rgba(13, 20, 38, .58);
  --glass-strong: rgba(15, 23, 42, .86);
  --border: rgba(148, 163, 184, .16);
  --border-soft: rgba(148, 163, 184, .09);
  --field: rgba(8, 13, 28, .5);
  --field-border: rgba(148, 163, 184, .18);
  --hover: rgba(148, 163, 184, .08);
  --accent: #818cf8;
  --accent-2: #c084fc;
  --ok: #34d399;
  --warn: #fbbf24;
  --bad: #fb7185;
  --info: #60a5fa;
  --shadow: 0 30px 80px rgba(0, 0, 0, .55);
  --btn-bg: rgba(30, 41, 59, .72);
  --btn-bg-hover: rgba(129, 140, 248, .22);
  --btn-border: rgba(129, 140, 248, .3);
  --btn-glow: rgba(2, 6, 23, .45);
  --btn-glow-hover: rgba(129, 140, 248, .24);
  --thead-bg: rgba(27, 38, 65, .98);
  --thead-hover: #2b3b63;
  --table-bg: rgba(4, 9, 20, .42);
  --table-line: rgba(148, 163, 184, .22);
  --zebra: rgba(129, 140, 248, .09);
  --zebra-hover: rgba(129, 140, 248, .18);
  --dialog-head-bg: rgba(15, 23, 42, .86);
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
html, body { min-height: 100%; }
/* 原生 dialog 打开时不会锁住页面滚动，滚轮落在遮罩上仍会滚动背后的控制台；
   这里统一锁根节点，并预留滚动条槽位避免开关弹窗时页面横向抖动 */
html { scrollbar-gutter: stable; }
html.dialog-open, html.dialog-open body { overflow: hidden; }
body {
  margin: 0;
  color: var(--text);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  background:
    radial-gradient(1000px 640px at 8% 4%, rgba(245, 158, 11, .28), transparent 62%),
    radial-gradient(900px 700px at 92% 10%, rgba(124, 58, 237, .34), transparent 60%),
    radial-gradient(1000px 760px at 55% 108%, rgba(6, 182, 212, .2), transparent 62%),
    linear-gradient(150deg, #f3f5fb, #e9edf8 48%, #eef0fa);
  background-attachment: fixed;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}
:root[data-theme="dark"] body { background:
    radial-gradient(1000px 640px at 8% 4%, rgba(245, 158, 11, .18), transparent 62%),
    radial-gradient(900px 700px at 92% 10%, rgba(124, 58, 237, .26), transparent 60%),
    radial-gradient(1000px 760px at 55% 108%, rgba(6, 182, 212, .14), transparent 62%),
    linear-gradient(150deg, #060a14, #0b1222 48%, #100a20);
  }
body::before {
  content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 0;
  background-image:
    linear-gradient(rgba(100, 116, 139, .05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(100, 116, 139, .05) 1px, transparent 1px);
  background-size: 72px 72px;
  mask-image: radial-gradient(circle at 50% 30%, #000 5%, transparent 76%);
}
.aurora { position: fixed; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; }
.aurora span { position: absolute; border-radius: 50%; filter: blur(70px); opacity: .5; animation: drift 18s ease-in-out infinite alternate; }
.aurora span:nth-child(1) { width: 26rem; height: 26rem; left: -8rem; top: 12%; background: rgba(249, 115, 22, .4); }
.aurora span:nth-child(2) { width: 30rem; height: 30rem; right: -10rem; top: -6rem; background: rgba(124, 58, 237, .42); animation-delay: -6s; }
.aurora span:nth-child(3) { width: 24rem; height: 24rem; right: 18%; bottom: -12rem; background: rgba(6, 182, 212, .3); animation-delay: -11s; }
@keyframes drift { from { transform: translate3d(0, 0, 0) scale(1); } to { transform: translate3d(24px, 34px, 0) scale(1.12); } }
.topbar, .wrap { position: relative; z-index: 1; }
.topbar {
  position: sticky; top: 12px; z-index: 30;
  width: min(1240px, calc(100% - 24px));
  margin: 14px auto 0;
  display: flex; align-items: center; justify-content: space-between; gap: 1rem;
  padding: .7rem 1rem;
  border-radius: 1.15rem;
  background: var(--glass);
  border: 1px solid var(--border);
  box-shadow: var(--shadow), inset 0 1px 0 rgba(255, 255, 255, .35);
  backdrop-filter: blur(24px) saturate(160%);
  -webkit-backdrop-filter: blur(24px) saturate(160%);
}
.brand { display: flex; align-items: center; gap: .7rem; min-width: 0; }
.brand > div { min-width: 0; overflow: hidden; }
.logo {
  width: 2.55rem; height: 2.55rem; border-radius: .8rem; flex: none;
  display: grid; place-items: center; color: #0b1020; text-decoration: none; cursor: pointer;
  background: linear-gradient(135deg, #fbbf24, #f97316);
  box-shadow: 0 .5rem 1.2rem rgba(249, 115, 22, .32);
  transition: transform .18s ease, box-shadow .18s ease, filter .18s ease;
}
.logo:hover { transform: translateY(-1px); box-shadow: 0 .7rem 1.5rem rgba(249, 115, 22, .42); filter: brightness(1.05); }
.logo:active { transform: scale(.94); }
.logo:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.logo svg { width: 1.4rem; height: 1.4rem; }
.brand h1 { margin: 0; font-size: .98rem; font-weight: 800; letter-spacing: .02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.brand p { margin: .16rem 0 0; color: var(--muted); font-size: .68rem; letter-spacing: .16em; text-transform: uppercase; }
.top-actions { display: flex; align-items: center; gap: .4rem; }
.icon-btn {
  width: 2.45rem; height: 2.45rem; display: grid; place-items: center;
  border-radius: .75rem; border: 1px solid var(--btn-border);
  background: var(--btn-bg); color: var(--muted); cursor: pointer;
  box-shadow: 0 .35rem .9rem var(--btn-glow);
  transition: transform .12s ease, background .2s ease, color .2s ease, border-color .2s ease, box-shadow .2s ease;
}
.icon-btn:hover {
  color: var(--text); background: var(--btn-bg-hover); border-color: var(--accent);
  box-shadow: 0 .45rem 1.15rem var(--btn-glow-hover);
}
.icon-btn:active { transform: scale(.95); }
.back-top {
  position: fixed; right: 1rem; right: max(1rem, env(safe-area-inset-right));
  bottom: 1.1rem; bottom: max(1.1rem, env(safe-area-inset-bottom));
  z-index: 80; width: 2.8rem; height: 2.8rem;
  display: grid; place-items: center;
  border-radius: .85rem; border: 1px solid var(--btn-border);
  background: var(--glass-strong); color: var(--text);
  box-shadow: 0 .7rem 1.6rem var(--btn-glow), inset 0 1px 0 rgba(255, 255, 255, .3);
  backdrop-filter: blur(18px) saturate(150%);
  -webkit-backdrop-filter: blur(18px) saturate(150%);
  cursor: pointer; opacity: 0; visibility: hidden;
  transform: translateY(12px) scale(.94);
  transition: opacity .2s ease, visibility .2s ease, transform .2s ease,
    background .2s ease, color .2s ease, box-shadow .2s ease;
}
.back-top.show { opacity: 1; visibility: visible; transform: none; }
.back-top:hover { background: var(--btn-bg-hover); color: var(--accent); transform: translateY(-1px); }
.back-top:active { transform: scale(.94); }
.back-top:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.back-top svg { width: 1.15rem; height: 1.15rem; }
.icon-btn.danger:hover {
  color: var(--bad); border-color: rgba(220, 38, 38, .4);
  background: rgba(220, 38, 38, .12); box-shadow: 0 .4rem 1rem rgba(220, 38, 38, .16);
}
.icon-btn svg { width: 1.15rem; height: 1.15rem; }
.theme-sun { display: none; }
:root[data-theme="dark"] .theme-sun { display: block; }
:root[data-theme="dark"] .theme-moon { display: none; }
::selection { background: rgba(99, 102, 241, .28); color: inherit; }
.wrap { width: min(1240px, calc(100% - 24px)); margin: 1rem auto 2rem; display: flex; flex-direction: column; gap: 1rem; }
.stats-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .9rem; }
.stat-card {
  position: relative; overflow: hidden;
  padding: 1rem 1.05rem;
  border-radius: 1.1rem;
  background: var(--glass); border: 1px solid var(--border);
  box-shadow: var(--shadow), inset 0 1px 0 rgba(255, 255, 255, .28);
  backdrop-filter: blur(22px) saturate(150%);
  -webkit-backdrop-filter: blur(22px) saturate(150%);
}
.stat-card::after {
  content: ""; position: absolute; right: -34px; top: -34px; width: 118px; height: 118px;
  border-radius: 50%; background: radial-gradient(circle, rgba(99, 102, 241, .2), transparent 70%);
}
.stat-ico {
  width: 2.15rem; height: 2.15rem; border-radius: .65rem;
  display: grid; place-items: center; color: #fff; margin-bottom: .6rem;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  box-shadow: 0 .45rem 1rem rgba(99, 102, 241, .32);
}
.stat-card:nth-child(2) .stat-ico { background: linear-gradient(135deg, #f59e0b, #f97316); box-shadow: 0 .45rem 1rem rgba(249, 115, 22, .3); }
.stat-card:nth-child(3) .stat-ico { background: linear-gradient(135deg, #06b6d4, #0ea5e9); box-shadow: 0 .45rem 1rem rgba(14, 165, 233, .3); }
.stat-card:nth-child(4) .stat-ico { background: linear-gradient(135deg, #10b981, #059669); box-shadow: 0 .45rem 1rem rgba(16, 185, 129, .3); }
.stat-ico svg { width: 1.15rem; height: 1.15rem; }
.stat-label { color: var(--muted); font-size: .76rem; font-weight: 700; letter-spacing: .05em; }
.stat-value { margin-top: .18rem; font-size: 1.85rem; font-weight: 800; letter-spacing: -.02em; font-variant-numeric: tabular-nums; line-height: 1.15; }
.panel {
  border-radius: 1.25rem; overflow: hidden;
  background: var(--glass); border: 1px solid var(--border);
  box-shadow: var(--shadow), inset 0 1px 0 rgba(255, 255, 255, .26);
  backdrop-filter: blur(24px) saturate(160%);
  -webkit-backdrop-filter: blur(24px) saturate(160%);
}
.panel-head { padding: 1rem 1.1rem .85rem; display: flex; flex-wrap: wrap; gap: .9rem; align-items: flex-end; justify-content: space-between; }
.panel-head h2 { margin: 0; font-size: 1.02rem; font-weight: 800; letter-spacing: .01em; }
#list-summary { margin: .22rem 0 0; color: var(--muted); font-size: .76rem; }
.toolbar { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
.search { position: relative; }
.search svg { position: absolute; left: .7rem; top: 50%; transform: translateY(-50%); width: .95rem; height: .95rem; color: var(--muted); pointer-events: none; }
.search input {
  height: 2.3rem; width: 15rem; max-width: 100%; padding: 0 .8rem 0 2.15rem;
  border-radius: .68rem; border: 1px solid var(--field-border);
  background: var(--field); color: var(--text); font-size: .84rem; outline: none;
  transition: border-color .2s ease, box-shadow .2s ease;
  font-family: inherit;
}
.search input:focus { border-color: var(--accent); box-shadow: 0 0 0 .2rem rgba(99, 102, 241, .16); }
select.filter {
  height: 2.3rem; padding: 0 .55rem; border-radius: .68rem;
  border: 1px solid var(--field-border); background: var(--field); color: var(--text);
  font-size: .82rem; outline: none; cursor: pointer; font-family: inherit;
}
select.filter:focus { border-color: var(--accent); }
.btn {
  height: 2.3rem; padding: 0 .85rem; border-radius: .68rem;
  border: 1px solid var(--btn-border); background: var(--btn-bg); color: var(--text);
  font-size: .82rem; font-weight: 700; cursor: pointer; max-width: 100%; white-space: nowrap;
  display: inline-flex; align-items: center; justify-content: center; gap: .38rem;
  box-shadow: 0 .35rem .9rem var(--btn-glow);
  transition: transform .12s ease, background .2s ease, box-shadow .2s ease, color .2s ease, border-color .2s ease, opacity .2s ease;
  font-family: inherit;
}
.toolbar .btn#btn-select {
  color: var(--accent);
  background: linear-gradient(135deg, rgba(79, 70, 229, .2), rgba(147, 51, 234, .14));
  border-color: rgba(79, 70, 229, .38);
}
.toolbar .btn#btn-select:hover:not(:disabled) {
  color: var(--accent);
  background: linear-gradient(135deg, rgba(79, 70, 229, .3), rgba(147, 51, 234, .22));
  border-color: var(--accent);
}

.btn:hover:not(:disabled) {
  background: var(--btn-bg-hover); border-color: var(--accent);
  box-shadow: 0 .45rem 1.15rem var(--btn-glow-hover);
}
.btn:active:not(:disabled) { transform: scale(.97); }
.btn:disabled { opacity: .42; cursor: not-allowed; }
.btn svg { width: .95rem; height: .95rem; }
.btn.danger {
  color: #fff; border-color: transparent;
  background: linear-gradient(135deg, #e11d48, #be123c);
  box-shadow: 0 .45rem 1rem rgba(225, 29, 72, .26);
}
.btn.danger:hover:not(:disabled) {
  color: #fff; border-color: transparent;
  background: linear-gradient(135deg, #e11d48, #be123c);
  filter: brightness(1.07); box-shadow: 0 .55rem 1.3rem rgba(225, 29, 72, .34);
}
.btn.ghost.danger {
  color: var(--bad); background: rgba(220, 38, 38, .1);
  border-color: rgba(220, 38, 38, .3); box-shadow: 0 .3rem .8rem rgba(220, 38, 38, .1);
}
.btn.ghost.danger:hover:not(:disabled) { background: rgba(220, 38, 38, .17); box-shadow: 0 .4rem 1rem rgba(220, 38, 38, .18); }
.progress { position: relative; height: 2px; overflow: hidden; background: transparent; }
.progress.active::after {
  content: ""; position: absolute; inset: 0; width: 45%;
  background: linear-gradient(90deg, transparent, var(--accent), var(--accent-2), transparent);
  animation: slide 1.1s linear infinite;
}
@keyframes slide { from { transform: translateX(-110%); } to { transform: translateX(280%); } }
.table-wrap {
  padding: 0 .45rem; overflow: auto; max-height: clamp(20rem, 60vh, 46rem);
  scrollbar-gutter: stable; transition: opacity .2s ease;
  border-radius: .9rem; background: var(--table-bg);
  scrollbar-color: var(--table-line) transparent; scrollbar-width: thin;
}
.table-wrap::-webkit-scrollbar { width: 8px; height: 8px; }
.table-wrap::-webkit-scrollbar-track { background: transparent; }
.table-wrap::-webkit-scrollbar-thumb { background: var(--table-line); border-radius: 999px; }
.table-wrap::-webkit-scrollbar-corner { background: var(--table-bg); }
.table-wrap.loading { opacity: .5; pointer-events: none; }
table { width: 100%; min-width: 1200px; border-collapse: separate; border-spacing: 0; table-layout: fixed; background: var(--table-bg); }
thead th {
  position: sticky; top: 0; z-index: 2;
  text-align: center; padding: .62rem .55rem;
  font-size: .71rem; font-weight: 800; letter-spacing: .07em; color: var(--text);
  background: var(--thead-bg); backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--table-line); white-space: nowrap; user-select: none;
}
thead th + th, tbody td + td { border-left: 1px solid var(--table-line); }
#rules-table thead th:nth-child(1) { width: 3%; }
#rules-table thead th:nth-child(2) { width: 15%; }
#rules-table thead th:nth-child(3) { width: 9%; }
#rules-table thead th:nth-child(4) { width: 9%; }
#rules-table thead th:nth-child(5) { width: 10%; }
#rules-table thead th:nth-child(6) { width: 10%; }
#rules-table thead th:nth-child(7) { width: 10%; }
#rules-table thead th:nth-child(8) { width: 6%; }
#rules-table thead th:nth-child(9) { width: 9%; }
#rules-table thead th:nth-child(10) { width: 8%; }
#rules-table thead th:nth-child(11) { width: 11%; }
#rules-table thead th:first-child { border-top-left-radius: .75rem; }
#rules-table thead th:last-child { border-top-right-radius: .75rem; }
thead th[data-sort] { cursor: pointer; transition: color .18s ease, background .18s ease; }
thead th[data-sort]:hover { color: var(--text); background: var(--thead-hover); }
thead th[data-sort]::after { content: "↕"; margin-left: .3rem; opacity: .35; font-size: .82em; }
thead th[data-sort].sort-asc::after { content: "↑"; opacity: 1; color: var(--accent); }
thead th[data-sort].sort-desc::after { content: "↓"; opacity: 1; color: var(--accent); }
#rules-table tbody td {
  padding: .68rem .55rem; font-size: .83rem; text-align: center;
  border-bottom: 1px solid var(--border-soft); vertical-align: middle;
}
#rules-table tbody tr { transition: background-color .2s ease; }
#rules-table tbody tr:nth-child(even) { background: var(--zebra); }
#rules-table tbody tr:hover { background: var(--zebra-hover); }
#rules-table tbody tr:last-child td { border-bottom: 0; }
.cell-value { min-width: 0; max-width: 100%; }
.longtext {
  display: block; width: 100%; max-width: 100%; margin: 0; padding: 0;
  border: 0; background: transparent; color: inherit; font: inherit;
  line-height: 1.45; text-align: left; white-space: nowrap;
  overflow: hidden; text-overflow: ellipsis; cursor: zoom-in;
  appearance: none; -webkit-appearance: none;
}
.longtext:hover { color: var(--accent); }
.longtext:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.marquee {
  width: 100%; max-width: 100%; overflow: hidden; text-align: center;
}
.marquee-track { display: inline-flex; align-items: center; white-space: nowrap; max-width: none; }
.marquee-copy { display: inline-block; }
.marquee.scrolling { text-align: left; }
.marquee.scrolling .marquee-track { animation: marquee-scroll linear infinite; }
.marquee.scrolling .marquee-copy { padding-right: 2.8rem; }
.marquee:hover .marquee-track { animation-play-state: paused; }
.marquee.geo-run .marquee-track { animation-play-state: running; }
@keyframes marquee-scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
.code-link { color: var(--accent); font-weight: 800; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; text-decoration: none; }
.code-link:hover { text-decoration: underline; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.secret { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: var(--muted); letter-spacing: .05em; }
.secret.plain { color: var(--text); letter-spacing: 0; }
.badge {
  display: inline-flex; align-items: center; gap: .24rem;
  padding: .16rem .5rem; border-radius: 999px; border: 1px solid transparent;
  font-size: .69rem; font-weight: 800; white-space: nowrap;
}
.badge.ok { color: var(--ok); background: rgba(5, 150, 105, .12); border-color: rgba(5, 150, 105, .2); }
.badge.warn { color: var(--warn); background: rgba(217, 119, 6, .12); border-color: rgba(217, 119, 6, .2); }
.badge.bad { color: var(--bad); background: rgba(220, 38, 38, .12); border-color: rgba(220, 38, 38, .2); }
.badge.info { color: var(--info); background: rgba(37, 99, 235, .12); border-color: rgba(37, 99, 235, .2); }
.badge.muted { color: var(--muted); background: var(--hover); border-color: var(--border); }
.actions { display: flex; gap: .3rem; justify-content: center; }
.mini {
  width: 1.95rem; height: 1.95rem; display: inline-grid; place-items: center;
  border-radius: .55rem; border: 1px solid var(--btn-border);
  background: var(--btn-bg); color: var(--muted); cursor: pointer;
  box-shadow: 0 .2rem .55rem var(--btn-glow);
  transition: transform .12s ease, color .2s ease, background .2s ease, border-color .2s ease, box-shadow .2s ease;
}
.mini:hover {
  color: var(--text); background: var(--btn-bg-hover); border-color: var(--accent);
  box-shadow: 0 .3rem .8rem var(--btn-glow-hover);
}
.mini:active { transform: scale(.92); }
.mini.danger:hover {
  color: var(--bad); border-color: rgba(220, 38, 38, .4);
  background: rgba(220, 38, 38, .12);
}
.mini svg { width: .9rem; height: .9rem; }
.checkbox { width: 1rem; height: 1rem; accent-color: var(--accent); cursor: pointer; }
.cell-check { width: 2.2rem; display: none; }
.select-mode .cell-check { display: table-cell; }
.pagination {
  display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .7rem;
  padding: .85rem 1.1rem; border-top: 1px solid var(--border);
}
.page-size { display: flex; align-items: center; gap: .45rem; color: var(--muted); font-size: .76rem; }
.page-size select {
  height: 2rem; padding: 0 .4rem; border-radius: .55rem;
  border: 1px solid var(--field-border); background: var(--field); color: var(--text); font-size: .78rem;
}
.pages { display: flex; align-items: center; gap: .35rem; }
.page-btn {
  width: 2.05rem; height: 2.05rem; display: grid; place-items: center;
  border-radius: .58rem; border: 1px solid var(--btn-border);
  background: var(--btn-bg); color: var(--muted); cursor: pointer;
  box-shadow: 0 .2rem .55rem var(--btn-glow);
  transition: background .2s ease, color .2s ease, border-color .2s ease, box-shadow .2s ease, transform .12s ease;
}
.page-btn:hover:not(:disabled) {
  color: var(--text); background: var(--btn-bg-hover); border-color: var(--accent);
  box-shadow: 0 .3rem .8rem var(--btn-glow-hover);
}
.page-btn:active:not(:disabled) { transform: scale(.94); }
.page-btn:disabled { opacity: .35; cursor: not-allowed; }
.btn:focus-visible, .icon-btn:focus-visible, .mini:focus-visible, .page-btn:focus-visible,
.code-link:focus-visible {
  outline: 2px solid var(--accent); outline-offset: 2px;
}
.marquee .code-link:focus-visible { outline-offset: -2px; }
button, .code-link { touch-action: manipulation; }
.table-wrap a, .table-wrap button, .table-wrap input { scroll-margin-top: 3.2rem; }
.dialog-scroll input, .dialog-scroll select, .dialog-scroll textarea,
.dialog-scroll button, .dialog-scroll .field { scroll-margin-top: 4.5rem; }
.page-btn svg { width: .95rem; height: .95rem; }
#page-info { min-width: 7.2rem; text-align: center; color: var(--muted); font-size: .78rem; font-variant-numeric: tabular-nums; }
.empty { padding: 3.2rem 1rem; text-align: center; color: var(--muted); font-size: .85rem; }
.empty svg { width: 3rem; height: 3rem; opacity: .38; margin-bottom: .7rem; }
.foot { text-align: center; color: var(--muted); font-size: .72rem; letter-spacing: .04em; }
dialog {
  border: 0; padding: 0; background: transparent;
  width: min(650px, calc(100vw - 2rem));
  margin: auto;
  max-height: calc(100vh - 2rem);
  max-height: calc(100dvh - 2rem);
  overflow: visible;
}
dialog::backdrop { background: rgba(3, 7, 18, .55); backdrop-filter: blur(7px); }
.dialog-card {
  display: flex; flex-direction: column;
  max-height: calc(100vh - 3rem);
  max-height: calc(100dvh - 3rem);
  overflow: hidden;
  padding: 0;
  border-radius: 1.2rem;
  background: var(--glass-strong); border: 1px solid var(--border);
  box-shadow: var(--shadow), inset 0 1px 0 rgba(255, 255, 255, .3);
  backdrop-filter: blur(28px) saturate(160%);
  -webkit-backdrop-filter: blur(28px) saturate(160%);
  animation: pop .26s cubic-bezier(.22, 1, .36, 1);
}
.dialog-scroll {
  flex: 1 1 auto; min-height: 0; overflow: auto;
  overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
  padding: .95rem 1.2rem 1.25rem;
  padding-bottom: max(1.25rem, env(safe-area-inset-bottom));
  border-radius: 0 0 1rem 1rem; scrollbar-gutter: stable;
}
@keyframes pop { from { opacity: 0; transform: scale(.98); } to { opacity: 1; transform: none; } }
.dialog-head {
  position: relative; top: auto; z-index: 4; flex: 0 0 auto;
  display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem;
  margin: 0; padding: 1.15rem 1.2rem .75rem;
  background: var(--dialog-head-bg); border-bottom: 1px solid var(--border-soft);
  border-radius: 1.2rem 1.2rem 0 0;
  backdrop-filter: blur(18px) saturate(140%);
  -webkit-backdrop-filter: blur(18px) saturate(140%);
}
.dialog-head h3 { margin: 0; font-size: 1.02rem; font-weight: 800; }
.dialog-head p { margin: .22rem 0 0; color: var(--muted); font-size: .76rem; }
#content-dialog { width: min(820px, calc(100vw - 1.4rem)); }
#content-dialog .dialog-scroll { display: flex; flex-direction: column; overflow: hidden; }
.content-view-meta {
  flex: 0 0 auto;
  display: flex; align-items: center; flex-wrap: wrap; gap: .35rem .7rem;
  margin: 0 0 .65rem; color: var(--muted); font-size: .74rem;
}
.content-view-text {
  flex: 0 1 auto; min-height: 0; min-width: 0; max-height: 100%;
  margin: 0; padding: .85rem 1rem;
  overflow: auto; white-space: pre; overflow-wrap: normal; tab-size: 4;
  border: 1px solid var(--border); border-radius: .75rem; background: var(--table-bg);
  color: var(--text); font: .8rem/1.65 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.content-view-text:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
#content-dialog .dialog-actions { flex: 0 0 auto; }
@media (max-width: 860px) {
  #content-dialog { width: calc(100vw - 1.2rem); }
  .content-view-text { font-size: .76rem; }
}
.dialog-actions { display: flex; justify-content: flex-end; gap: .55rem; margin-top: 1.1rem; flex-wrap: wrap; }
.small { max-width: 26rem; margin: 0 auto; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: .8rem; }
.form-grid .full { grid-column: 1 / -1; }
.form-stack { display: grid; grid-template-columns: 1fr; gap: .7rem; }
.settings-form { transition: opacity .18s ease; }
.settings-form.loading { opacity: .55; pointer-events: none; }
/* 站点设置开关：整行可点，滑轨与滑块使用和按钮一致的玻璃高光 */
.settings-switches { display: grid; gap: .55rem; margin-top: .9rem; }
.switch-row {
  display: flex; align-items: center; justify-content: space-between; gap: .8rem;
  padding: .65rem .75rem; border: 1px solid var(--border); border-radius: .72rem;
  background: var(--field); cursor: pointer;
  transition: border-color .2s ease, background .2s ease, transform .15s ease;
}
.switch-row:hover { border-color: rgba(99, 102, 241, .3); background: var(--btn-bg-hover); }
.switch-row:active { transform: scale(.995); }
.switch-copy { min-width: 0; display: flex; flex-direction: column; gap: .16rem; text-align: left; }
.switch-copy strong { color: var(--text); font-size: .8rem; font-weight: 700; }
.switch-copy span { color: var(--muted); font-size: .67rem; line-height: 1.45; overflow-wrap: anywhere; }
.switch-control { position: relative; flex: none; display: inline-flex; width: 2.75rem; height: 1.55rem; }
.switch-control input { position: absolute; inset: 0; z-index: 2; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.switch-track {
  position: absolute; inset: 0; border-radius: 999px;
  border: 1px solid var(--border); background: var(--hover);
  box-shadow: inset 0 1px 2px rgba(15, 23, 42, .16);
  transition: background .25s ease, border-color .25s ease, box-shadow .25s ease;
}
.switch-thumb {
  position: absolute; top: .18rem; left: .18rem; width: 1.17rem; height: 1.17rem;
  border-radius: 50%; background: #f8fafc;
  box-shadow: 0 .15rem .35rem rgba(15, 23, 42, .28);
  transition: transform .25s cubic-bezier(.22, 1, .36, 1), background .25s ease;
}
.switch-control input:checked + .switch-track {
  border-color: transparent; background: linear-gradient(135deg, #6366f1, #8b5cf6);
  box-shadow: 0 .3rem .8rem rgba(99, 102, 241, .28);
}
.switch-control input:checked + .switch-track .switch-thumb { transform: translateX(1.22rem); }
.switch-control input:focus-visible + .switch-track { outline: 2px solid var(--accent); outline-offset: 2px; }
#backup-dialog { width: min(1080px, calc(100vw - 2rem)); }
.backup-section { padding: .95rem 0; border-bottom: 1px solid var(--border); }
.backup-section:first-child { padding-top: 0; }
.backup-section:last-child { padding-bottom: 0; border-bottom: 0; }
.backup-section h4 { margin: 0 0 .25rem; font-size: .9rem; font-weight: 800; }
.backup-section > p { margin: 0 0 .8rem; color: var(--muted); font-size: .74rem; line-height: 1.6; }
.backup-dropzone {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .35rem;
  min-height: 7.5rem; padding: 1rem; border: 1.5px dashed var(--border);
  border-radius: .8rem; background: var(--field); color: var(--muted);
  text-align: center; cursor: pointer; outline: none;
  transition: border-color .2s ease, background .2s ease, color .2s ease, transform .2s ease;
}
.backup-dropzone:hover, .backup-dropzone:focus-visible, .backup-dropzone.dragover {
  border-color: var(--accent); background: var(--field); color: var(--text);
}
.backup-dropzone.dragover { transform: scale(1.005); }
.backup-dropzone svg { width: 1.65rem; height: 1.65rem; color: var(--accent); }
.backup-dropzone strong { font-size: .82rem; }
.backup-dropzone span { font-size: .7rem; }
.backup-file-name { margin: .5rem 0 0; color: var(--muted); font-size: .73rem; overflow-wrap: anywhere; }
.backup-progress { margin-top: .8rem; }
.backup-progress-head { display: flex; align-items: center; gap: .45rem; color: var(--muted); font-size: .74rem; }
.backup-spinner { width: .85rem; height: .85rem; border: 2px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: backup-spin .8s linear infinite; }
@keyframes backup-spin { to { transform: rotate(360deg); } }
.backup-progress-track { height: .3rem; margin-top: .45rem; overflow: hidden; border-radius: 999px; background: var(--hover); }
.backup-progress-track span { display: block; width: 0; height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--accent), var(--accent-2)); transition: width .25s ease; }
.backup-conflicts { margin-top: 1rem; }
.backup-conflict-head h5 { margin: 0 0 .2rem; font-size: .88rem; }
.backup-conflict-head p { margin: 0 0 .6rem; color: var(--muted); font-size: .72rem; line-height: 1.55; }
.backup-conflict-wrap {
  overflow: auto; max-height: 25rem; border: 1px solid var(--border); border-radius: .75rem;
  background: var(--table-bg); scrollbar-gutter: stable;
  scrollbar-color: var(--table-line) transparent; scrollbar-width: thin;
  cursor: grab;
}
.backup-conflict-wrap.dragging { cursor: grabbing; user-select: none; -webkit-user-select: none; }
.backup-conflict-wrap .btn { cursor: pointer; }
.backup-conflict-wrap::-webkit-scrollbar { width: 8px; height: 8px; }
.backup-conflict-wrap::-webkit-scrollbar-thumb { background: var(--table-line); border-radius: 999px; }
.backup-conflict-wrap::-webkit-scrollbar-corner { background: var(--table-bg); }
.backup-conflict-table { width: 100%; min-width: 1080px; border-collapse: separate; border-spacing: 0; table-layout: fixed; }
.backup-conflict-table th, .backup-conflict-table td { white-space: nowrap; }
.backup-conflict-table th {
  position: sticky; top: 0; z-index: 1; padding: .6rem .55rem;
  background: var(--thead-bg); color: var(--text); text-align: left;
  font-size: .71rem; font-weight: 800; border-bottom: 1px solid var(--table-line);
}
.backup-conflict-table td { padding: .55rem; border-bottom: 1px solid var(--border-soft); font-size: .76rem; vertical-align: middle; text-align: left; }
.backup-conflict-table tr:last-child td { border-bottom: 0; }
.backup-conflict-table .conflict-code { font-family: ui-monospace, monospace; color: var(--accent); }
.backup-conflict-table .marquee { width: 100%; text-align: left; }
.backup-conflict-table .conflict-source .badge { flex: none; }
.backup-conflict-table .conflict-actions { text-align: right; }
.backup-conflict-table .conflict-row { transition: opacity .25s ease, transform .25s ease; }
.backup-conflict-table .conflict-row.leaving { opacity: 0; transform: translateX(.6rem); }
.backup-conflict-table .conflict-row.incoming { background: rgba(79, 70, 229, .06); }
.backup-conflict-table .conflict-row.existing { background: transparent; }
.backup-conflict-table .btn { height: 1.9rem; padding: 0 .65rem; font-size: .73rem; }
.backup-settings-diff {
  margin-bottom: 1rem; overflow: hidden;
  border: 1px solid var(--border); border-radius: .75rem; background: var(--table-bg);
}
.backup-settings-diff .backup-conflict-head { padding: .7rem .8rem 0; }
.settings-diff-table { width: 100%; min-width: 0; table-layout: fixed; border-collapse: collapse; }
.settings-diff-table th, .settings-diff-table td {
  padding: .55rem .6rem; border-bottom: 1px solid var(--border-soft);
  text-align: left; vertical-align: top; font-size: .75rem; line-height: 1.5;
}
.settings-diff-table th { background: var(--thead-bg); color: var(--muted); font-size: .69rem; }
.settings-diff-table th:first-child { width: 15%; }
.settings-diff-table th:nth-child(2), .settings-diff-table th:nth-child(3) { width: 42.5%; }
.settings-diff-table td { overflow-wrap: anywhere; white-space: pre-wrap; }
.settings-diff-table tr.diff td { background: rgba(245, 158, 11, .08); }
.settings-diff-table tr:last-child td { border-bottom: 0; }
.settings-diff-actions { display: flex; justify-content: flex-end; gap: .5rem; flex-wrap: wrap; padding: .6rem .8rem .8rem; }
@media (max-width: 860px) {
  #backup-dialog { width: calc(100vw - 1.2rem); }
  .backup-conflict-table { min-width: 980px; table-layout: fixed; }
  .settings-diff-table th:first-child { width: 18%; }
  .settings-diff-table th:nth-child(2), .settings-diff-table th:nth-child(3) { width: 41%; }
}

.form-message { margin: .7rem 0 0; font-size: .8rem; line-height: 1.5; }
.form-message.ok { color: var(--ok); }
.form-message.error { color: var(--bad); }
.field-error { margin: -.25rem 0 .55rem; color: var(--bad); font-size: .72rem; line-height: 1.4; }
.field-error:empty { display: none; }
.field.invalid input, .field.invalid textarea, .field.invalid select {
  border-color: rgba(220, 38, 38, .55);
  box-shadow: 0 0 0 .18rem rgba(220, 38, 38, .12);
}
.geo-panel { display: flex; flex-direction: column; gap: .9rem; }
.geo-loading { display: flex; align-items: center; gap: .7rem; padding: 1.4rem .2rem; color: var(--muted); font-size: .86rem; }
.geo-spinner {
  width: 1.3rem; height: 1.3rem; flex: none; border-radius: 50%;
  border: 2px solid var(--field-border); border-top-color: var(--accent);
  animation: geo-spin .8s linear infinite;
}
@keyframes geo-spin { to { transform: rotate(360deg); } }
.geo-result { padding: 1rem; border-radius: .8rem; background: var(--field); border: 1px solid var(--border); }
.geo-label { display: block; color: var(--muted); font-size: .72rem; font-weight: 800; letter-spacing: .06em; }
.geo-value { display: block; margin-top: .4rem; color: var(--text); font-size: .95rem; line-height: 1.5; overflow-wrap: anywhere; }
.geo-error {
  margin: 0; padding: .7rem .8rem; border-radius: .7rem;
  background: rgba(220, 38, 38, .1); border: 1px solid rgba(220, 38, 38, .25);
  color: var(--bad); font-size: .8rem; line-height: 1.5;
}
.geo-note { margin: 0; color: var(--muted); font-size: .72rem; line-height: 1.6; }
.field label { display: block; margin-bottom: .34rem; color: var(--muted); font-size: .74rem; font-weight: 800; letter-spacing: .03em; }
.field input, .field select, .field textarea {
  width: 100%; padding: .55rem .7rem;
  border-radius: .65rem; border: 1px solid var(--field-border);
  background: var(--field); color: var(--text); font-size: .86rem; outline: none;
  font-family: inherit; transition: border-color .2s ease, box-shadow .2s ease;
}
.field input:focus, .field select:focus, .field textarea:focus { border-color: var(--accent); box-shadow: 0 0 0 .2rem rgba(99, 102, 241, .15); }
.field textarea { min-height: 6.5rem; resize: vertical; line-height: 1.5; }
.field input[readonly] { opacity: .62; cursor: not-allowed; }
.hintline { margin: .6rem 0 0; color: var(--muted); font-size: .72rem; line-height: 1.6; }
.security-box { margin-top: .95rem; padding-top: .95rem; border-top: 1px solid var(--border); }
.security-box h4 { margin: 0 0 .2rem; font-size: .88rem; font-weight: 800; }
.log-list { display: flex; flex-direction: column; gap: .5rem; max-height: 55vh; overflow: auto; }
.log-item {
  display: grid; grid-template-columns: 9.6rem minmax(0, 1.5fr) minmax(0, 1fr); gap: .6rem; align-items: center;
  padding: .55rem .7rem; border-radius: .7rem;
  border: 1px solid var(--border); background: var(--field); font-size: .77rem;
}
.log-main { display: flex; align-items: center; gap: .35rem; min-width: 0; }
.log-main .badge { flex: 0 0 auto; }
.log-main .marquee { flex: 1 1 auto; min-width: 0; text-align: left; }
.log-item .time { color: var(--muted); font-variant-numeric: tabular-nums; }
.log-item .detail { white-space: nowrap; word-break: normal; }
.log-item .ip { min-width: 0; color: var(--muted); font-family: ui-monospace, monospace; font-size: .72rem; }
.log-item .ip .marquee { text-align: left; }
.toast {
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
  transition: opacity .22s ease, transform .22s ease;
}
.toast::before {
  content: ""; flex: 0 0 auto; width: .55rem; height: .55rem; border-radius: 50%;
  background: #93c5fd; box-shadow: 0 0 0 .2rem rgba(147, 197, 253, .2);
}
.toast.show { opacity: 1; transform: translate(-50%, 0); }
.toast.success {
  color: #ecfdf5; background: rgba(5, 150, 105, .97);
  border-color: rgba(52, 211, 153, .8);
  box-shadow: 0 .9rem 2.2rem rgba(0, 0, 0, .34), 0 0 0 .18rem rgba(16, 185, 129, .16);
}
.toast.success::before { background: #6ee7b7; box-shadow: 0 0 0 .2rem rgba(110, 231, 183, .2); }
.toast.error, .toast.warn, .toast.warning {
  color: #fef2f2; background: rgba(185, 28, 28, .97);
  border-color: rgba(248, 113, 113, .85);
  box-shadow: 0 .9rem 2.2rem rgba(0, 0, 0, .34), 0 0 0 .18rem rgba(239, 68, 68, .16);
}
.toast.error::before, .toast.warn::before, .toast.warning::before {
  background: #fca5a5; box-shadow: 0 0 0 .2rem rgba(252, 165, 165, .2);
}
@media (max-width: 1024px) {
  /* 移动端与平板统一 16px，避免 iOS 聚焦输入框时自动放大页面 */
  input, select, textarea,
  .search input, select.filter, .page-size select,
  .field input, .field select, .field textarea { font-size: 16px; }
}
@media (max-width: 980px) {
  .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .search input { width: 12rem; }
}
@media (max-width: 860px) {
  .topbar { top: 8px; padding: .6rem .7rem; flex-wrap: wrap; row-gap: .5rem; }
  .brand { flex: 1 1 100%; }
  .top-actions { width: 100%; justify-content: flex-end; gap: .3rem; }
  .icon-btn { width: 2.2rem; height: 2.2rem; }
  .brand p { display: none; }
  .brand h1 { font-size: .9rem; }
  .logo { width: 2.2rem; height: 2.2rem; }
  .wrap { width: calc(100% - 16px); margin-top: .7rem; }
  .panel-head { align-items: stretch; }
  .toolbar { width: 100%; min-width: 0; }
  .search { flex: 1 1 100%; }
  .search input { width: 100%; font-size: 16px; }
  select.filter { font-size: 16px; }
  .table-wrap { max-height: 68vh; padding: 0 .25rem; -webkit-overflow-scrolling: touch; }
  #rules-table { min-width: 1200px; table-layout: fixed; }
  #rules-table thead { display: table-header-group; }
  #rules-table thead tr { display: table-row; }
  #rules-table thead th { display: table-cell; }
  #rules-table tbody { display: table-row-group; width: auto; }
  #rules-table tbody tr {
    width: auto; margin: 0; padding: 0; border: 0; border-radius: 0;
    background: transparent; overflow: visible;
  }
  #rules-table tbody tr:nth-child(even) { background: var(--zebra); }
  #rules-table tbody tr:hover { background: var(--zebra-hover); }
  #rules-table tbody td {
    display: table-cell; width: auto; padding: .62rem .5rem;
    border-bottom: 1px solid var(--border-soft); text-align: center; font-size: .78rem;
  }
  #rules-table tbody td::before { content: none; display: none; }
  #rules-table thead th + th, #rules-table tbody td + td { border-left: 1px solid var(--table-line); }
  #rules-table .cell-check { display: none; }
  #rules-table.select-mode .cell-check { display: table-cell; }
  #rules-table .longtext { max-width: 100%; margin: 0; text-align: left; }
  #rules-table .actions { justify-content: center; }
  .pagination { flex-direction: column; align-items: stretch; }
  .pages { flex-wrap: wrap; justify-content: center; }
  .log-item { grid-template-columns: 1fr; gap: .15rem; }
  .form-grid { grid-template-columns: 1fr; }
  dialog { width: calc(100vw - 1.2rem); max-height: calc(100vh - 1.2rem); max-height: calc(100dvh - 1.2rem); }
  .dialog-card { padding: 0; border-radius: 1rem; max-height: calc(100vh - 1.2rem); max-height: calc(100dvh - 1.2rem); }
  .dialog-head { padding: .85rem 1rem .7rem; border-radius: 1rem 1rem 0 0; }
  .dialog-scroll { padding: .85rem 1rem 1.1rem; padding-bottom: max(1.1rem, env(safe-area-inset-bottom)); }
  .dialog-actions { justify-content: center; }
  .dialog-actions .btn { flex: 1 1 auto; }
  .stat-value { font-size: 1.55rem; }
  .stat-card { padding: .85rem .9rem; }
  .btn, .field input, .field select, .field textarea { font-size: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
  .marquee-track { animation: none !important; }
  .geo-spinner { animation: none !important; }
  .backup-spinner { animation: none !important; }
}
html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
/* 触屏设备统一 16px，避免 iOS/WebView 聚焦输入框时自动放大页面 */
@media (pointer: coarse) {
  input, select, textarea { font-size: 16px !important; }
  .btn { font-size: 16px !important; }
}
</style>
</head>
<body>
<div class="aurora" aria-hidden="true"><span></span><span></span><span></span></div>
<header class="topbar">
  <div class="brand">
    <a class="logo" href="/" target="_blank" rel="noopener noreferrer" title="新窗口打开主页" aria-label="新窗口打开主页">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M10.5 13.5l3-3"/><path d="M8.5 10.5l-1 1a3.5 3.5 0 0 0 5 5l1-1"/><path d="M15.5 13.5l1-1a3.5 3.5 0 0 0-5-5l-1 1"/></svg>
    </a>
    <div>
      <h1>${name} · 管理控制台</h1>
      <p>运行于 Cloudflare · Worker</p>
    </div>
  </div>
  <div class="top-actions">
    ${themeToggleMarkup('theme-toggle', 'icon-btn')}
    <button class="icon-btn" id="btn-settings" title="站点设置" aria-label="站点设置">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6h.09a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1Z"/></svg>
    </button>
    <button class="icon-btn" id="btn-logs" title="操作日志" aria-label="操作日志">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4.5V9H8"/><path d="M12 7.5V12l3 1.8"/></svg>
    </button>
    <button class="icon-btn" id="btn-backup" title="备份与恢复" aria-label="备份与恢复">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5.5" rx="7.5" ry="3"/><path d="M4.5 5.5v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/><path d="M4.5 11.5v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/></svg>
    </button>
    <button class="icon-btn" id="btn-refresh" title="刷新数据" aria-label="刷新数据">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M20.5 4.5V9H16"/></svg>
    </button>
    <button class="icon-btn danger" id="btn-logout" title="退出登录" aria-label="退出登录">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 8V5.5A1.5 1.5 0 0 0 13 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H13a1.5 1.5 0 0 0 1.5-1.5V16"/><path d="M10 12h10"/><path d="M17 8.5l3.5 3.5L17 15.5"/></svg>
    </button>
  </div>
</header>

<main class="wrap">
  <section class="stats-grid" aria-label="数据概览">
    <article class="stat-card">
      <div class="stat-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M10 13.5l4-4"/><path d="M8 11l-1.4 1.4a3.5 3.5 0 0 0 5 5L13 16"/><path d="M16 13l1.4-1.4a3.5 3.5 0 0 0-5-5L11 8"/></svg></div>
      <div class="stat-label">后缀总数</div>
      <div class="stat-value" id="stat-rules" data-value="0">0</div>
    </article>
    <article class="stat-card">
      <div class="stat-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg></div>
      <div class="stat-label">今日新增</div>
      <div class="stat-value" id="stat-today-rules" data-value="0">0</div>
    </article>
    <article class="stat-card">
      <div class="stat-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l5-5 4 4 8-8"/><path d="M17 8h3v3"/></svg></div>
      <div class="stat-label">总转址数</div>
      <div class="stat-value" id="stat-visits" data-value="0">0</div>
    </article>
    <article class="stat-card">
      <div class="stat-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z"/><path d="M12 7v5l3.5 2"/></svg></div>
      <div class="stat-label">今日转址</div>
      <div class="stat-value" id="stat-today-visits" data-value="0">0</div>
    </article>
  </section>

  <section class="panel">
    <div class="panel-head">
      <div>
        <h2>短链列表</h2>
        <p id="list-summary">正在加载…</p>
      </div>
      <div class="toolbar">
        <div class="search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>
          <input id="search" type="search" placeholder="搜索后缀 / 内容 / IP / 密码 等关键词" autocomplete="off">
        </div>
        <select class="filter" id="filter-type" aria-label="按类型筛选">
          <option value="">全部类型</option>
          <option value="link">缩短链接</option>
          <option value="html">HTML网页</option>
          <option value="text">txt文本</option>
          <option value="page">网页文本</option>
          <option value="iframe">iframe网页</option>
        </select>
        <button class="btn" id="btn-select">多选</button>
        <button class="btn ghost danger" id="btn-delete-expired">删除过期</button>
        <button class="btn danger" id="btn-delete-selected" hidden>删除选中<span id="selected-count"></span></button>
        <button class="btn" id="btn-cancel-select" hidden>取消所有选中</button>
      </div>
    </div>
    <div class="progress" id="progress" aria-hidden="true"></div>
    <div class="table-wrap">
      <table id="rules-table">
        <thead>
          <tr>
            <th class="cell-check"><input class="checkbox" id="select-all" type="checkbox" aria-label="全选当前页"></th>
            <th>长链接内容</th>
            <th data-sort="code">后缀</th>
            <th>后缀密码</th>
            <th>访问密码</th>
            <th>客户端 IP</th>
            <th data-sort="expiration">到期时间</th>
            <th>阅后即焚</th>
            <th>类型</th>
            <th data-sort="last_update">最后更新</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody id="tbody"></tbody>
      </table>
      <div class="empty" id="empty" hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5h16v10H4z"/><path d="M4 10h4l1.5 2h5L16 10h4"/><path d="M7 19h10"/></svg>
        <div>暂无数据</div>
      </div>
    </div>
    <div class="pagination">
      <div class="page-size">
        <span>每页</span>
        <select id="page-size">
          <option value="5">5</option>
          <option value="10" selected>10</option>
          <option value="15">15</option>
          <option value="20">20</option>
          <option value="50">50</option>
          <option value="100">100</option>
          <option value="200">200</option>
          <option value="500">500</option>
          <option value="1000">1000</option>
        </select>
        <span>条</span>
      </div>
      <div class="pages">
        <button class="page-btn" id="page-first" title="第一页" aria-label="第一页"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 6l-6 6 6 6M18 6l-6 6 6 6"/></svg></button>
        <button class="page-btn" id="page-prev" title="上一页" aria-label="上一页"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6l-6 6 6 6"/></svg></button>
        <span id="page-info">1 / 1</span>
        <button class="page-btn" id="page-next" title="下一页" aria-label="下一页"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 6l6 6-6 6"/></svg></button>
        <button class="page-btn" id="page-last" title="最后一页" aria-label="最后一页"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 6l6 6-6 6M6 6l6 6-6 6"/></svg></button>
      </div>
    </div>
  </section>

  <footer class="foot">数据存储于 Cloudflare D1 · 时间统一为北京时间（UTC+8）</footer>
</main>

<dialog id="edit-dialog" aria-labelledby="edit-title">
  <div class="dialog-card">
    <div class="dialog-head">
      <div>
        <h3 id="edit-title">编辑短链</h3>
        <p>修改后立即生效，后缀不可更改</p>
      </div>
      <button class="icon-btn" data-close aria-label="关闭"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>
    <div class="dialog-scroll">
    <form id="edit-form" novalidate>
      <div class="form-grid">
        <div class="field">
          <label for="edit-code">后缀</label>
          <input id="edit-code" type="text" readonly>
        </div>
        <div class="field">
          <label for="edit-type">类型</label>
          <select id="edit-type">
            <option value="link">缩短链接</option>
            <option value="html">HTML网页</option>
            <option value="text">txt文本</option>
            <option value="page">网页文本</option>
            <option value="iframe">iframe网页</option>
          </select>
        </div>
        <div class="field full">
          <label for="edit-long-url">内容（长链接 / 文本 / HTML）</label>
          <textarea id="edit-long-url" required maxlength="100000" aria-describedby="edit-long-url-error"></textarea>
          <p class="field-error" id="edit-long-url-error" aria-live="polite"></p>
        </div>
        <div class="field">
          <label for="edit-password">后缀密码（留空表示无密码）</label>
          <input id="edit-password" type="text" autocomplete="new-password" maxlength="120" aria-describedby="edit-password-error">
          <p class="field-error" id="edit-password-error" aria-live="polite"></p>
        </div>
        <div class="field">
          <label for="edit-access-password">访问密码（留空表示无需密码）</label>
          <input id="edit-access-password" type="text" autocomplete="new-password" maxlength="200" aria-describedby="edit-access-password-error">
          <p class="field-error" id="edit-access-password-error" aria-live="polite"></p>
        </div>
        <div class="field">
          <label for="edit-burn">阅后即焚</label>
          <select id="edit-burn">
            <option value="false">不启用</option>
            <option value="true">启用</option>
          </select>
        </div>
        <div class="field">
          <label for="edit-expiration">到期时间（北京时间，留空永久）</label>
          <input id="edit-expiration" type="datetime-local">
        </div>
        <div class="field">
          <label for="edit-ip">创建时客户端 IP</label>
          <input id="edit-ip" type="text" readonly placeholder="无客户端 IP">
        </div>
      </div>
      <div class="dialog-actions">
        <button type="button" class="btn" data-close>取消</button>
        <button type="submit" class="btn danger" id="edit-save">保存修改</button>
      </div>
    </form>
    </div>
  </div>
</dialog>

<dialog id="content-dialog" aria-labelledby="content-title">
  <div class="dialog-card">
    <div class="dialog-head">
      <div>
        <h3 id="content-title">完整内容</h3>
        <p>保留原始换行、空格和缩进，可直接复制</p>
      </div>
      <button class="icon-btn" data-close aria-label="关闭"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>
    <div class="dialog-scroll">
      <div class="content-view-meta" id="content-view-meta"></div>
      <pre class="content-view-text" id="content-view-text" tabindex="0"></pre>
      <div class="dialog-actions">
        <button class="btn" type="button" id="content-copy">复制内容</button>
        <button class="btn" type="button" data-close>关闭</button>
      </div>
    </div>
  </div>
</dialog>

<dialog id="settings-dialog" aria-labelledby="settings-title">
  <div class="dialog-card">
    <div class="dialog-head">
      <div>
        <h3 id="settings-title">站点设置</h3>
      </div>
      <button class="icon-btn" data-close aria-label="关闭"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>
    <div class="dialog-scroll">
    <form id="settings-form" class="settings-form">
      <div class="field" style="margin-bottom:.8rem;">
        <label for="set-site-name">站点名称</label>
        <input id="set-site-name" type="text" maxlength="40" aria-describedby="set-site-name-error">
        <p class="field-error" id="set-site-name-error" aria-live="polite"></p>
      </div>
      <div class="field" style="margin-bottom:.8rem;">
        <label for="set-email">联系方式</label>
        <input id="set-email" type="text" maxlength="120" placeholder="邮箱、电话、微信或其他联系方式，留空则不展示" aria-describedby="set-email-error">
        <p class="field-error" id="set-email-error" aria-live="polite"></p>
      </div>
      <div class="field">
        <label for="set-img">背景图地址</label>
        <input id="set-img" type="text" maxlength="2000" placeholder="留空使用内置艺术渐变背景" aria-describedby="set-img-error">
        <p class="field-error" id="set-img-error" aria-live="polite"></p>
      </div>
      <div class="settings-switches">
        <label class="switch-row" for="set-show-ip-geo">
          <span class="switch-copy">
            <strong id="set-show-ip-geo-label">页脚显示 IP 归属地</strong>
            <span id="set-show-ip-geo-desc">联系信息下方加载 /?id=svg 徽章</span>
          </span>
          <span class="switch-control">
            <input id="set-show-ip-geo" type="checkbox" role="switch" aria-labelledby="set-show-ip-geo-label" aria-describedby="set-show-ip-geo-desc" checked>
            <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
          </span>
        </label>
        <label class="switch-row" for="set-show-browser">
          <span class="switch-copy">
            <strong id="set-show-browser-label">页脚显示浏览器信息</strong>
            <span id="set-show-browser-desc">联系信息下方加载 /?id=ua 徽章（设备与浏览器）</span>
          </span>
          <span class="switch-control">
            <input id="set-show-browser" type="checkbox" role="switch" aria-labelledby="set-show-browser-label" aria-describedby="set-show-browser-desc" checked>
            <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
          </span>
        </label>
      </div>
      <p class="hintline">CF Worker里环境变量中的 EMAIL / IMG / SITE_NAME 是初始默认值，此处保存的配置优先级更高，<br>联系方式支持邮箱、电话、微信及任意文本，留空时首页不显示联系方式；<br>背景图建议使用国内可访问的 HTTPS 图片地址，<br>两个页脚的徽章开关默认开启，按访客实际请求信息生成。</p>
      <div class="dialog-actions">
        <button type="button" class="btn" data-close>取消</button>
        <button type="submit" class="btn danger" id="settings-save">保存设置</button>
      </div>
    </form>
    <div class="security-box">
      <h4>账号安全</h4>
      <form id="password-form" novalidate>
        <div class="form-stack">
          <div class="field">
            <label for="pwd-current">当前密码</label>
            <input id="pwd-current" type="text" autocomplete="current-password" maxlength="200" required aria-describedby="pwd-current-error">
            <p class="field-error" id="pwd-current-error" aria-live="polite"></p>
          </div>
          <div class="field">
            <label for="pwd-new">新密码</label>
            <input id="pwd-new" type="text" autocomplete="new-password" minlength="4" maxlength="200" required aria-describedby="pwd-new-error">
            <p class="field-error" id="pwd-new-error" aria-live="polite"></p>
          </div>
          <div class="field">
            <label for="pwd-confirm">确认新密码</label>
            <input id="pwd-confirm" type="text" autocomplete="new-password" minlength="4" maxlength="200" required aria-describedby="pwd-confirm-error">
            <p class="field-error" id="pwd-confirm-error" aria-live="polite"></p>
          </div>
        </div>
        <p id="password-message" class="form-message" role="status" hidden></p>
        <div class="dialog-actions" style="justify-content:space-between;">
          <button type="button" class="btn ghost danger" id="logout-all">退出所有设备</button>
          <button type="submit" class="btn danger" id="password-save">更新密码</button>
        </div>
      </form>
    </div>
    </div>
  </div>
</dialog>

<dialog id="logs-dialog" aria-labelledby="logs-title">
  <div class="dialog-card">
    <div class="dialog-head">
      <div>
        <h3 id="logs-title">操作日志</h3>
        <p>仅记录控制台最近约 500 条的操作记录</p>
      </div>
      <button class="icon-btn" data-close aria-label="关闭"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>
    <div class="dialog-scroll">
    <div class="log-list" id="log-list"><div class="empty">加载中…</div></div>
    <div class="dialog-actions">
      <button type="button" class="btn" data-close>关闭</button>
      <button type="button" class="btn ghost danger" id="logs-clear">清空日志</button>
    </div>
    </div>
  </div>
</dialog>

<dialog id="geo-dialog" aria-labelledby="geo-title">
  <div class="dialog-card small">
    <div class="dialog-head">
      <div>
        <h3 id="geo-title">客户端 IP 归属地</h3>
      </div>
      <button class="icon-btn" data-close aria-label="关闭"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>
    <div class="dialog-scroll">
    <div class="geo-panel">
      <div class="geo-loading" id="geo-loading" role="status" aria-live="polite" hidden>
        <span class="geo-spinner" aria-hidden="true"></span>
        <span>正在查询归属地…</span>
      </div>
      <div class="geo-result" id="geo-result" role="status" aria-live="polite" hidden>
        <strong class="geo-value" id="geo-value"></strong>
      </div>
      <p class="form-message geo-error" id="geo-error" role="alert" hidden></p>
    </div>
    <div class="dialog-actions">
      <button type="button" class="btn" data-close>关闭</button>
      <button type="button" class="btn" id="geo-retry" hidden>重新查询</button>
    </div>
    </div>
  </div>
</dialog>

<dialog id="confirm-dialog" aria-labelledby="confirm-title">
  <div class="dialog-card small">
    <div class="dialog-head">
      <div>
        <h3 id="confirm-title">确认操作</h3>
        <p id="confirm-message">确定要执行此操作吗？</p>
      </div>
    </div>
    <div class="dialog-scroll">
    <div class="dialog-actions">
      <button type="button" class="btn" id="confirm-cancel">取消</button>
      <button type="button" class="btn danger" id="confirm-ok">确认</button>
    </div>
    </div>
  </div>
</dialog>

<dialog id="backup-dialog" aria-labelledby="backup-title">
  <div class="dialog-card">
    <div class="dialog-head">
      <div>
        <h3 id="backup-title">备份与恢复</h3>
        <p>完整导出短链、统计与站点设置，或从本项目备份文件恢复</p>
      </div>
      <button class="icon-btn" data-close aria-label="关闭"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>
    <div class="dialog-scroll">
      <section class="backup-section">
        <h4>导出备份</h4>
        <p>导出所有短链记录，包含后缀密码、访问密码、有效期、类型和客户端 IP 等字段。文件名格式为“站点名称_年-月-日_数量.json”。</p>
        <button class="btn" id="backup-export" type="button">导出备份</button>
        <p class="form-message" id="backup-export-message" role="status" hidden></p>
      </section>

      <section class="backup-section">
        <h4>恢复备份</h4>
        <p>只接受本项目导出的 <code>.json</code> 备份文件。导入时会先写入不冲突的短链，统计保留较大值；重名后缀和站点设置差异会在下方列出，由你选择保留备份版本还是现有版本。</p>
        <div class="backup-dropzone" id="backup-dropzone" role="button" tabindex="0" aria-label="拖入或选择备份文件" aria-describedby="backup-file-name backup-restore-error">
          <input id="backup-file" type="file" accept=".json,application/json" hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4"/><path d="M7.5 8.5 12 4l4.5 4.5"/><path d="M5 14.5v3A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5v-3"/></svg>
          <strong>拖入备份文件，或点击选择</strong>
          <span>仅支持本项目导出的 .json 文件</span>
        </div>
        <p class="backup-file-name" id="backup-file-name">未选择文件</p>
        <p class="form-message error" id="backup-restore-error" role="alert" hidden></p>
        <div class="backup-progress" id="backup-progress" role="status" aria-live="polite" hidden>
          <div class="backup-progress-head"><span class="backup-spinner" aria-hidden="true"></span><span id="backup-progress-text">正在处理…</span></div>
          <div class="backup-progress-track"><span id="backup-progress-fill"></span></div>
        </div>
        <button class="btn danger" id="backup-import" type="button" disabled>开始导入</button>

        <div class="backup-conflicts" id="backup-conflicts" hidden>
          <div class="backup-settings-diff" id="backup-settings-diff" hidden>
            <div class="backup-conflict-head">
              <h5>站点设置差异</h5>
              <p>备份和当前站点的设置不同，请选择要保留的一份。</p>
            </div>
            <table class="settings-diff-table">
              <thead><tr><th>项目</th><th>备份</th><th>现有</th></tr></thead>
              <tbody id="backup-settings-values"></tbody>
            </table>
            <div class="settings-diff-actions">
              <button class="btn" type="button" data-settings-action="existing">保留现有设置</button>
              <button class="btn danger" type="button" data-settings-action="backup">导入备份设置</button>
            </div>
          </div>
          <div class="backup-conflict-head" id="backup-rule-head">
            <h5>发现重名后缀 <span id="backup-conflict-count">0</span> 个</h5>
            <p>请逐条选择要导入或保留的条目。表格支持横向滚动和拖拽滚动，超长内容会以滚动展示。</p>
          </div>
          <div class="backup-conflict-wrap" id="backup-conflict-wrap">
            <table class="backup-conflict-table">
              <colgroup>
                <col style="width:9rem">
                <col style="width:5.5rem">
                <col style="width:18rem">
                <col style="width:9rem">
                <col style="width:9rem">
                <col style="width:11rem">
                <col style="width:7rem">
                <col style="width:7rem">
              </colgroup>
              <thead>
                <tr><th>后缀</th><th>版本</th><th>内容</th><th>后缀密码</th><th>访问密码</th><th>到期时间</th><th>类型</th><th>操作</th></tr>
              </thead>
              <tbody id="backup-conflict-body"></tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  </div>
</dialog>

<div class="toast" id="toast" role="status" aria-live="polite"></div>
<button type="button" class="back-top" id="back-top" aria-label="回到顶部" title="回到顶部" aria-hidden="true">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="M6.5 10.5 12 5l5.5 5.5"/></svg>
</button>

<script>
(function () {
  'use strict';

  var TYPE_LABELS = {
    link: '缩短链接', html: 'HTML网页', text: 'txt文本', page: '网页文本', iframe: 'iframe网页'
  };
  var ACTION_LABELS = {
    'login-ok': '登录成功', 'login-fail': '登录失败', 'logout': '退出登录',
    'edit': '编辑规则', 'delete': '删除规则', 'batch-delete': '批量删除',
    'delete-expired': '清理过期', 'settings': '修改设置', 'clear-logs': '清空日志', 'restore': '恢复备份'
  };
  var ICONS = {
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/>',
    edit: '<path d="M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="M13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v5M14 11v5"/>'
  };

  function $(id) { return document.getElementById(id); }

  // 原生 dialog 不会阻止页面滚动，需要手动锁定；嵌套弹窗（如操作日志里再查归属地）
  // 只有全部关闭后才恢复，避免关掉上层弹窗时背后页面提前可滚动
  function lockPageScroll() {
    document.documentElement.classList.add('dialog-open');
  }
  function unlockPageScroll() {
    if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('dialog-open');
  }
  function openDialog(dialog) {
    if (!dialog || dialog.open) return;
    dialog.showModal();
    lockPageScroll();
  }

  function icon(name, size) {
    return '<svg viewBox="0 0 24 24" width="' + (size || 15) + '" height="' + (size || 15) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function setFieldError(input, errorId, message) {
    var errorEl = $(errorId);
    if (errorEl) errorEl.textContent = message || '';
    var field = input.closest('.field');
    if (field) field.classList.toggle('invalid', !!message);
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    return !message;
  }

  function checkLength(input, errorId, options) {
    var raw = input.value;
    var value = options.trim ? raw.trim() : raw;
    var allowOriginal = options.allowOriginal && raw === (input.dataset.original || '');
    var message = '';
    if (options.required && !value) {
      message = options.requiredMessage || '请填写内容';
    } else if (value && !allowOriginal && value.length < options.min) {
      message = options.label + '至少 ' + options.min + ' 位';
    } else if (value.length > options.max) {
      message = options.label + '不能超过 ' + options.max + ' 位';
    }
    return setFieldError(input, errorId, message);
  }

  function validateEditContent() {
    return checkLength($('edit-long-url'), 'edit-long-url-error', {
      min: 1,
      max: 100000,
      label: '内容',
      trim: true,
      required: true,
      requiredMessage: '内容不能为空',
    });
  }

  function validateEditPassword() {
    return checkLength($('edit-password'), 'edit-password-error', {
      min: 4, max: 120, label: '后缀密码', allowOriginal: true,
    });
  }

  function validateEditAccessPassword() {
    return checkLength($('edit-access-password'), 'edit-access-password-error', {
      min: 4, max: 200, label: '访问密码', allowOriginal: true,
    });
  }

  function validateEditFields(focusInvalid) {
    var checks = [
      [$('edit-long-url'), validateEditContent],
      [$('edit-password'), validateEditPassword],
      [$('edit-access-password'), validateEditAccessPassword],
    ];
    var first = null;
    checks.forEach(function (item) {
      if (!item[1]() && !first) first = item[0];
    });
    if (first && focusInvalid) first.focus();
    return !first;
  }

  function validateSettingsFields(focusInvalid) {
    var siteName = $('set-site-name');
    var email = $('set-email');
    var img = $('set-img');
    var siteOk = checkLength(siteName, 'set-site-name-error', { min: 1, max: 40, label: '站点名称' });
    var emailOk = checkLength(email, 'set-email-error', { min: 1, max: 120, label: '联系方式' });
    var imgOk = checkLength(img, 'set-img-error', { min: 1, max: 2000, label: '背景图地址' });
    var first = null;
    if (!siteOk) first = siteName;
    else if (!emailOk) first = email;
    else if (!imgOk) first = img;
    if (first && focusInvalid) first.focus();
    return siteOk && emailOk && imgOk;
  }

  function validatePasswordFields(focusInvalid) {
    var current = $('pwd-current');
    var next = $('pwd-new');
    var confirmInput = $('pwd-confirm');
    var currentOk = checkLength(current, 'pwd-current-error', {
      min: 1, max: 200, label: '当前密码', required: true, requiredMessage: '请输入当前密码',
    });
    var nextOk = checkLength(next, 'pwd-new-error', {
      min: 4, max: 200, label: '新密码', required: true, requiredMessage: '请输入新密码',
    });
    var confirmValue = confirmInput.value;
    var confirmMessage = '';
    if (!confirmValue) {
      confirmMessage = '请再次输入新密码';
    } else if (confirmValue.length < 4) {
      confirmMessage = '确认密码至少 4 位';
    } else if (confirmValue.length > 200) {
      confirmMessage = '确认密码不能超过 200 位';
    } else if (next.value !== confirmValue) {
      confirmMessage = '两次输入的新密码不一致';
    }
    var confirmOk = setFieldError(confirmInput, 'pwd-confirm-error', confirmMessage);
    var first = null;
    if (!currentOk) first = current;
    else if (!nextOk) first = next;
    else if (!confirmOk) first = confirmInput;
    if (first && focusInvalid) first.focus();
    return currentOk && nextOk && confirmOk;
  }
  function shortUrl(code) {
    return location.origin + '/' + encodeURIComponent(code);
  }

  var state = {
    page: 1, pageSize: 10, q: '', type: '', sort: 'last_update', order: 'desc',
    total: 0, rows: [], selected: new Set(), selectMode: false
  };

  var toastTimer = null;
  function toast(message, type) {
    var el = $('toast');
    var host = document.querySelector('dialog[open]') || document.body;
    if (el.parentElement !== host) host.appendChild(el);
    el.textContent = message;
    el.className = 'toast show ' + (type || '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 3600);
  }

  function api(path, options) {
    options = options || {};
    var headers = { 'X-Requested-With': 'fetch' };
    if (options.body) headers['Content-Type'] = 'application/json';
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, options.timeout || 12000);
    return fetch(path, {
      method: options.method || 'GET',
      headers: headers,
      body: options.body,
      credentials: 'same-origin',
      signal: controller.signal
    }).then(function (response) {
      if (response.status === 401) {
        location.href = '/admin-auth';
        throw new Error('登录已过期，请重新登录');
      }
      return response.text().then(function (text) {
        var data = null;
        if (text) {
          try { data = JSON.parse(text); } catch (e) { data = null; }
        }
        if (!response.ok) {
          throw new Error((data && data.error) || text || ('请求失败（HTTP ' + response.status + '）'));
        }
        return data;
      });
    }).catch(function (error) {
      if (error && error.name === 'AbortError') throw new Error('请求超时，请检查网络后重试');
      throw error;
    }).finally(function () { clearTimeout(timer); });
  }

  function setBusy(on) {
    $('progress').classList.toggle('active', on);
    document.querySelector('.table-wrap').classList.toggle('loading', on);
  }

  function setStat(id, value) {
    var el = $(id);
    if (!el) return;
    var from = Number(el.getAttribute('data-value') || 0);
    var to = Number(value) || 0;
    el.setAttribute('data-value', String(to));
    if (from === to) { el.textContent = to.toLocaleString('zh-CN'); return; }
    var start = performance.now();
    function step(now) {
      var t = Math.min(1, (now - start) / 420);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(from + (to - from) * eased).toLocaleString('zh-CN');
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function loadStats() {
    return api('/admin/api/stats').then(function (data) {
      setStat('stat-rules', data.totalRules);
      setStat('stat-today-rules', data.todayNewRules);
      setStat('stat-visits', data.totalVisits);
      setStat('stat-today-visits', data.todayVisits);
    }).catch(function (error) {
      toast(error.message, 'error');
    });
  }

  function queryString() {
    var params = new URLSearchParams();
    params.set('page', String(state.page));
    params.set('pageSize', String(state.pageSize));
    params.set('q', state.q);
    params.set('type', state.type);
    params.set('sort', state.sort);
    params.set('order', state.order);
    return params.toString();
  }

  var rulesSeq = 0;
  function loadRules() {
    var seq = ++rulesSeq;
    setBusy(true);
    return api('/admin/api/rules?' + queryString()).then(function (data) {
      if (seq !== rulesSeq) return;
      state.total = data.total || 0;
      var pages = Math.max(1, Math.ceil(state.total / state.pageSize));
      if (state.page > pages) {
        state.page = pages;
        return loadRules();
      }
      state.rows = data.rows || [];
      renderRows();
      renderPagination();
      updateSelectionUi();
    }).catch(function (error) {
      if (seq !== rulesSeq) return;
      toast(error.message, 'error');
    }).finally(function () {
      if (seq === rulesSeq) setBusy(false);
    });
  }

  function expiryInfo(value) {
    if (!value || value === 'null') return { text: '永久有效', cls: 'ok' };
    var timestamp = Date.parse(String(value).replace(' ', 'T') + '+08:00');
    if (isNaN(timestamp)) return { text: '格式异常', cls: 'muted' };
    if (timestamp <= Date.now()) return { text: '已过期', cls: 'bad' };
    return { text: value, cls: 'warn' };
  }

  function lastUpdateInfo(value) {
    return value
      ? { text: String(value), cls: 'info' }
      : { text: '—', cls: 'muted' };
  }

  function sortRowsLocally() {
    var field = state.sort;
    var direction = state.order === 'asc' ? 1 : -1;
    var ruleField = field === 'code' ? 'shortCode' : (field === 'last_update' ? 'lastUpdate' : field);
    function numericTime(value) {
      if (!value || value === 'null') return null;
      var timestamp = Date.parse(String(value).replace(' ', 'T') + '+08:00');
      return isNaN(timestamp) ? null : timestamp;
    }
    state.rows.sort(function (left, right) {
      var a;
      var b;
      if (ruleField === 'expiration' || ruleField === 'lastUpdate') {
        a = numericTime(left[ruleField]);
        b = numericTime(right[ruleField]);
        if (a === null && b === null) return 0;
        if (a === null) return 1;
        if (b === null) return -1;
      } else {
        a = String(left[ruleField] || '').toLowerCase();
        b = String(right[ruleField] || '').toLowerCase();
        var compared = a.localeCompare(b, 'zh-CN');
        if (compared !== 0) return compared * direction;
      }
      if (a === b) return String(left.shortCode || '').localeCompare(String(right.shortCode || ''), 'zh-CN') * direction;
      return (a < b ? -1 : 1) * direction;
    });
  }

  function marqueeHtml(inner) {
    return '<div class="marquee" data-marquee><div class="marquee-track"><span class="marquee-copy">'
      + inner + '</span></div></div>';
  }

  function setupMarquees() {
    var wrappers = document.querySelectorAll('#tbody [data-marquee], #log-list [data-marquee], #backup-conflict-body [data-marquee]');
    Array.prototype.forEach.call(wrappers, function (wrapper) {
      var track = wrapper.querySelector('.marquee-track');
      var first = track && track.querySelector('.marquee-copy');
      if (!track || !first) return;
      Array.prototype.forEach.call(track.querySelectorAll('.marquee-copy-clone'), function (node) { node.remove(); });
      wrapper.classList.remove('scrolling');
      track.style.animationDuration = '';
      var width = first.getBoundingClientRect().width;
      if (width <= wrapper.clientWidth + 1) return;
      var clone = first.cloneNode(true);
      clone.classList.add('marquee-copy-clone');
      clone.setAttribute('aria-hidden', 'true');
      Array.prototype.forEach.call(clone.querySelectorAll('a,button,input,select,textarea'), function (el) {
        el.tabIndex = -1;
      });
      track.appendChild(clone);
      wrapper.classList.add('scrolling');
      track.style.animationDuration = Math.max(14, Math.min(60, width / 26)).toFixed(1) + 's';
    });
  }

  // 鼠标拖拽冲突表格滚动；触屏继续使用系统自带的手指滚动，避免影响页面纵向滑动
  function setupDragScroll(wrap) {
    if (!wrap || wrap.dataset.dragReady === '1') return;
    wrap.dataset.dragReady = '1';
    var pointerId = null;
    var startX = 0;
    var startY = 0;
    var startLeft = 0;
    var startTop = 0;
    var moved = false;
    var suppressClick = false;

    wrap.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'touch' || event.button !== 0) return;
      if (event.target === wrap) return;
      var rect = wrap.getBoundingClientRect();
      if (event.clientX - rect.left >= wrap.clientWidth || event.clientY - rect.top >= wrap.clientHeight) return;
      if (event.target.closest('button, a, input, select, textarea, label')) return;
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      startLeft = wrap.scrollLeft;
      startTop = wrap.scrollTop;
      moved = false;
      suppressClick = false;
      wrap.classList.add('dragging');
      try {
        if (wrap.setPointerCapture) wrap.setPointerCapture(pointerId);
      } catch (error) {
        // 某些浏览器在指针已失效时可能抛错，保留原生滚动作为降级
      }
      event.preventDefault();
    });

    wrap.addEventListener('pointermove', function (event) {
      if (pointerId === null || event.pointerId !== pointerId) return;
      var dx = event.clientX - startX;
      var dy = event.clientY - startY;
      if (!moved && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) moved = true;
      if (!moved) return;
      suppressClick = true;
      wrap.scrollLeft = startLeft - dx;
      wrap.scrollTop = startTop - dy;
      event.preventDefault();
    });

    function finishDrag(event) {
      if (pointerId === null) return;
      var activeId = pointerId;
      pointerId = null;
      try {
        if (wrap.releasePointerCapture && wrap.hasPointerCapture && wrap.hasPointerCapture(activeId)) {
          wrap.releasePointerCapture(activeId);
        }
      } catch (error) {
        // 指针捕获已释放时忽略
      }
      wrap.classList.remove('dragging');
      if (moved) {
        setTimeout(function () { suppressClick = false; }, 0);
      }
    }

    wrap.addEventListener('pointerup', finishDrag);
    wrap.addEventListener('pointercancel', finishDrag);
    wrap.addEventListener('lostpointercapture', finishDrag);
    wrap.addEventListener('click', function (event) {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, true);
  }

  function rowHtml(rule, index) {
    var selected = state.selected.has(rule.shortCode) ? ' checked' : '';
    var expiry = expiryInfo(rule.expiration);
    var typeLabel = TYPE_LABELS[rule.type] || rule.type || '未知';
    var burn = String(rule.burnAfterReading) === 'true';
    var passwordCell = rule.password
      ? '<div class="cell-value">' + marqueeHtml('<span class="secret plain">' + esc(rule.password) + '</span>') + '</div>'
      : '<div class="cell-value"><span class="badge muted">无</span></div>';
    var accessPasswordCell = rule.accessPassword
      ? '<div class="cell-value">' + marqueeHtml('<span class="secret plain">' + esc(rule.accessPassword) + '</span>') + '</div>'
      : '<div class="cell-value"><span class="badge muted">无</span></div>';
    var ipCell = rule.clientIP
      ? marqueeHtml('<a class="code-link" href="/?ip=' + encodeURIComponent(rule.clientIP) + '" target="_blank" rel="noopener" data-action="geo" data-index="' + index + '" title="点击查询归属地">' + esc(rule.clientIP) + '</a>')
      : '<span style="color:var(--muted)">—</span>';
    var codeCell = marqueeHtml('<a class="code-link" href="/' + encodeURIComponent(rule.shortCode) + '" target="_blank" rel="noopener">' + esc(rule.shortCode) + '</a>');
    var expiryCell = marqueeHtml('<span class="badge ' + expiry.cls + '">' + esc(expiry.text) + '</span>');
    var lastUpdate = lastUpdateInfo(rule.lastUpdate);
    var lastUpdateCell = marqueeHtml('<span class="badge ' + lastUpdate.cls + '">' + esc(lastUpdate.text) + '</span>');
    return '<tr data-index="' + index + '">'
      + '<td class="cell-check"><input class="checkbox row-check" type="checkbox" value="' + esc(rule.shortCode) + '"' + selected + ' aria-label="选择 ' + esc(rule.shortCode) + '"></td>'
      + '<td><div class="cell-value"><button type="button" class="longtext" data-role="long-content" data-index="' + index + '" aria-haspopup="dialog" aria-controls="content-dialog" title="点击查看完整内容">' + esc(rule.longUrl) + '</button></div></td>'
      + '<td><div class="cell-value">' + codeCell + '</div></td>'
      + '<td>' + passwordCell + '</td>'
      + '<td>' + accessPasswordCell + '</td>'
      + '<td><div class="cell-value">' + ipCell + '</div></td>'
      + '<td><div class="cell-value">' + expiryCell + '</div></td>'
      + '<td><div class="cell-value">' + (burn ? '<span class="badge bad">启用</span>' : '<span class="badge muted">关闭</span>') + '</div></td>'
      + '<td><div class="cell-value"><span class="badge info">' + esc(typeLabel) + '</span></div></td>'
      + '<td class="mono" style="font-size:.75rem;color:var(--muted)"><div class="cell-value">' + lastUpdateCell + '</div></td>'
      + '<td class="cell-actions"><div class="cell-value"><div class="actions">'
      + '<button class="mini" data-action="copy" data-index="' + index + '" title="复制短链" aria-label="复制短链">' + icon('copy') + '</button>'
      + '<button class="mini" data-action="edit" data-index="' + index + '" title="编辑" aria-label="编辑">' + icon('edit') + '</button>'
      + '<button class="mini danger" data-action="delete" data-index="' + index + '" title="删除" aria-label="删除">' + icon('trash') + '</button>'
      + '</div></div></td>'
      + '</tr>';
  }

  function renderRows() {
    var tbody = $('tbody');
    tbody.innerHTML = state.rows.map(rowHtml).join('');
    setupMarquees();
    $('empty').hidden = state.rows.length > 0;
    $('list-summary').textContent = state.q || state.type
      ? '筛选结果 ' + state.total.toLocaleString('zh-CN') + ' 条'
      : '共 ' + state.total.toLocaleString('zh-CN') + ' 条短链';
    var all = state.rows.length > 0 && state.rows.every(function (rule) { return state.selected.has(rule.shortCode); });
    $('select-all').checked = all;
  }

  function renderPagination() {
    var pages = Math.max(1, Math.ceil(state.total / state.pageSize));
    $('page-info').textContent = state.page + ' / ' + pages;
    $('page-first').disabled = state.page <= 1;
    $('page-prev').disabled = state.page <= 1;
    $('page-next').disabled = state.page >= pages;
    $('page-last').disabled = state.page >= pages;
  }

  function updateSelectionUi() {
    var count = state.selected.size;
    $('selected-count').textContent = count ? '（' + count + '）' : '';
    $('btn-delete-selected').hidden = !state.selectMode;
    $('btn-delete-selected').disabled = count === 0;
    $('btn-cancel-select').hidden = !state.selectMode;
    $('btn-select').textContent = state.selectMode ? '退出多选' : '多选';
    document.getElementById('rules-table').classList.toggle('select-mode', state.selectMode);
  }

  function updateSortUi() {
    document.querySelectorAll('th[data-sort]').forEach(function (th) {
      var field = th.getAttribute('data-sort');
      var active = field === state.sort;
      th.classList.toggle('sort-asc', active && state.order === 'asc');
      th.classList.toggle('sort-desc', active && state.order === 'desc');
      th.setAttribute('aria-sort', active ? (state.order === 'asc' ? 'ascending' : 'descending') : 'none');
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    area.remove();
    return ok;
  }

  var confirmResolve = null;
  function askConfirm(options) {
    options = options || {};
    $('confirm-title').textContent = options.title || '确认操作';
    $('confirm-message').textContent = options.message || '确定要执行此操作吗？';
    $('confirm-ok').textContent = options.confirm || '确认';
    openDialog($('confirm-dialog'));
    return new Promise(function (resolve) { confirmResolve = resolve; });
  }
  function resolveConfirm(value) {
    var resolve = confirmResolve;
    confirmResolve = null;
    if (resolve) resolve(value);
  }

  function withBusy(button, label, task) {
    if (button.dataset.busy === '1') return;
    var original = button.innerHTML;
    button.dataset.busy = '1';
    button.disabled = true;
    button.textContent = label;
    Promise.resolve().then(task).finally(function () {
      button.dataset.busy = '';
      button.disabled = false;
      button.innerHTML = original;
    });
  }

  var restoreState = {
    file: null,
    data: null,
    busy: false,
    finished: false,
    conflicts: [],
    settingsConflict: null,
    imported: 0,
    seq: 0,
  };
  var MAX_BACKUP_FILE = 20 * 1024 * 1024;

  function backupFileName(data) {
    var site = String((data && data.siteName) || '备份')
      .replace(/[\\u0000-\\u001f\\\\/:*?"<>|\\r\\n]+/g, '_')
      .replace(/^\\.+$/, '')
      .trim() || '备份';
    var date = String((data && data.date) || '').trim();
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(date)) {
      try {
        date = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
        }).format(new Date());
      } catch (e) {
        date = new Date().toISOString().slice(0, 10);
      }
    }
    var count = Number(data && data.count);
    if (!Number.isFinite(count)) count = data && Array.isArray(data.rules) ? data.rules.length : 0;
    return site + '_' + date + '_' + count + '.json';
  }

  function downloadJson(data, filename) {
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function setBackupError(message) {
    var el = $('backup-restore-error');
    el.textContent = message || '';
    el.hidden = !message;
  }

  function setBackupProgress(value, text) {
    var wrap = $('backup-progress');
    if (value === null) {
      wrap.hidden = true;
      $('backup-progress-fill').style.width = '0%';
      $('backup-progress-text').textContent = '';
      return;
    }
    wrap.hidden = false;
    $('backup-progress-fill').style.width = Math.max(0, Math.min(100, value)) + '%';
    $('backup-progress-text').textContent = text || '';
  }

  function updateBackupImportButton() {
    $('backup-import').disabled = restoreState.busy || restoreState.finished || !restoreState.data;
  }

  function clearRestoreConflicts() {
    restoreState.conflicts = [];
    restoreState.settingsConflict = null;
    $('backup-conflict-body').innerHTML = '';
    $('backup-settings-values').innerHTML = '';
    $('backup-settings-diff').hidden = true;
    $('backup-conflicts').hidden = true;
    $('backup-conflict-count').textContent = '0';
  }

  function resetRestoreForm() {
    restoreState.seq++;
    restoreState.file = null;
    restoreState.data = null;
    restoreState.busy = false;
    restoreState.finished = false;
    restoreState.imported = 0;
    clearRestoreConflicts();
    $('backup-file').value = '';
    $('backup-file-name').textContent = '未选择文件';
    $('backup-export-message').hidden = true;
    setBackupError('');
    setBackupProgress(null);
    updateBackupImportButton();
  }

  function readBackupText(file) {
    if (file && typeof file.text === 'function') return file.text();
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = function () { reject(new Error('读取备份文件失败')); };
      reader.readAsText(file);
    });
  }

  function selectBackupFile(file) {
    if (restoreState.busy) return;
    var seq = ++restoreState.seq;
    restoreState.file = file || null;
    restoreState.data = null;
    restoreState.finished = false;
    clearRestoreConflicts();
    setBackupError('');
    setBackupProgress(null);
    updateBackupImportButton();
    $('backup-file').value = '';
    if (!file) {
      $('backup-file-name').textContent = '未选择文件';
      return;
    }
    if (!/\\.json$/i.test(file.name)) {
      $('backup-file-name').textContent = file.name;
      setBackupError('只支持本项目导出的 .json 备份文件');
      return;
    }
    if (!file.size) {
      $('backup-file-name').textContent = file.name;
      setBackupError('备份文件为空');
      return;
    }
    if (file.size > MAX_BACKUP_FILE) {
      $('backup-file-name').textContent = file.name;
      setBackupError('备份文件不能超过 20 MB');
      return;
    }
    $('backup-file-name').textContent = file.name + ' · 正在读取…';
    readBackupText(file).then(function (text) {
      if (seq !== restoreState.seq) return;
      var jsonText = text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
      if (!jsonText.trim()) throw new Error('备份文件为空');
      var data;
      try {
        data = JSON.parse(jsonText);
      } catch (e) {
        throw new Error('备份文件不是有效的 JSON');
      }
      if (!data || data.format !== 'short-url-backup' || !Array.isArray(data.rules)) {
        throw new Error('备份格式不匹配，请选择本项目导出的备份文件');
      }
      if (!data.rules.length) throw new Error('备份文件中没有可导入的数据');
      if (data.rules.length > 10000) throw new Error('备份文件中的记录过多');
      restoreState.file = file;
      restoreState.data = data;
      $('backup-file-name').textContent = file.name + ' · ' + data.rules.length + ' 条记录';
      setBackupError('');
      updateBackupImportButton();
    }).catch(function (error) {
      if (seq !== restoreState.seq) return;
      $('backup-file-name').textContent = file.name;
      restoreState.data = null;
      updateBackupImportButton();
      setBackupError(error.message || '读取备份文件失败');
    });
  }

  function exportBackup() {
    var button = $('backup-export');
    var message = $('backup-export-message');
    withBusy(button, '导出中…', function () {
      return api('/admin/api/backup', { timeout: 60000 }).then(function (data) {
        if (!data || data.format !== 'short-url-backup' || !Array.isArray(data.rules)) {
          throw new Error('服务器返回的备份格式不正确');
        }
        var filename = backupFileName(data);
        downloadJson(data, filename);
        message.textContent = '已导出 ' + data.rules.length + ' 条记录：' + filename;
        message.className = 'form-message ok';
        message.hidden = false;
        toast('备份已导出', 'success');
      }).catch(function (error) {
        message.textContent = '导出失败：' + (error.message || '请稍后重试');
        message.className = 'form-message error';
        message.hidden = false;
        toast(error.message || '导出失败', 'error');
      });
    });
  }

  function conflictValue(value) {
    return value
      ? marqueeHtml(esc(value))
      : '<span class="badge muted">无</span>';
  }

  function conflictRow(item, source, index) {
    var rule = item[source] || {};
    var expiry = expiryInfo(rule.expiration);
    var sourceLabel = source === 'incoming' ? '备份' : '现有';
    var sourceClass = source === 'incoming' ? 'info' : 'muted';
    var action = source === 'incoming' ? 'backup' : 'existing';
    var actionLabel = source === 'incoming' ? '导入备份' : '保留现有';
    return '<tr class="conflict-row ' + source + '" data-conflict-id="' + index + '">'
      + '<td>' + marqueeHtml('<span class="conflict-code">' + esc(rule.shortCode || item.code || '—') + '</span>') + '</td>'
      + '<td class="conflict-source"><span class="badge ' + sourceClass + '">' + sourceLabel + '</span></td>'
      + '<td>' + conflictValue(rule.longUrl) + '</td>'
      + '<td>' + conflictValue(rule.password) + '</td>'
      + '<td>' + conflictValue(rule.accessPassword) + '</td>'
      + '<td>' + marqueeHtml('<span class="badge ' + expiry.cls + '">' + esc(expiry.text) + '</span>') + '</td>'
      + '<td>' + marqueeHtml('<span class="badge info">' + esc(TYPE_LABELS[rule.type] || rule.type || '未知') + '</span>') + '</td>'
      + '<td class="conflict-actions"><button class="btn ' + (source === 'incoming' ? 'danger' : '') + '" type="button" data-restore-id="' + index + '" data-restore-action="' + action + '">' + actionLabel + '</button></td>'
      + '</tr>';
  }

  function settingsConflictValue(value, isFlag) {
    if (isFlag) {
      return value === '1' || value === true || value === 1
        ? '<span class="badge ok">显示</span>'
        : '<span class="badge muted">隐藏</span>';
    }
    return value ? esc(value) : '<span class="badge muted">空</span>';
  }

  function renderSettingsConflict() {
    var conflict = restoreState.settingsConflict;
    if (!conflict) {
      $('backup-settings-values').innerHTML = '';
      $('backup-settings-diff').hidden = true;
      return;
    }
    var incoming = conflict.incoming || {};
    var existing = conflict.existing || {};
    var rows = [
      ['站点名称', 'site_name', false],
      ['联系方式', 'email', false],
      ['背景图', 'img', false],
      ['页脚 IP 归属地', 'show_ip_geo', true],
      ['页脚浏览器信息', 'show_browser', true],
    ];
    $('backup-settings-values').innerHTML = rows.map(function (row) {
      var key = row[1];
      var changed = (incoming[key] || '') !== (existing[key] || '');
      return '<tr' + (changed ? ' class="diff"' : '') + '><td>' + row[0] + '</td>'
        + '<td>' + settingsConflictValue(incoming[key], row[2]) + '</td>'
        + '<td>' + settingsConflictValue(existing[key], row[2]) + '</td></tr>';
    }).join('');
    $('backup-settings-diff').hidden = false;
  }

  function hasRuleConflicts() {
    return restoreState.conflicts.some(Boolean);
  }

  function updateBackupConflictVisibility() {
    var rules = hasRuleConflicts();
    var settings = Boolean(restoreState.settingsConflict);
    $('backup-conflicts').hidden = !(rules || settings);
    $('backup-rule-head').hidden = !rules;
    $('backup-conflict-wrap').hidden = !rules;
    $('backup-settings-diff').hidden = !settings;
  }

  function finishRestoreConflictsIfDone() {
    if (hasRuleConflicts() || restoreState.settingsConflict) {
      updateBackupConflictVisibility();
      return;
    }
    $('backup-conflicts').hidden = true;
    setBackupProgress(100, '差异已处理完毕');
    toast('所有差异已处理完毕', 'success');
    loadRules();
    loadStats();
  }

  function renderRestoreConflicts(conflicts) {
    restoreState.conflicts = conflicts;
    $('backup-conflict-body').innerHTML = conflicts.map(function (item, index) {
      return conflictRow(item, 'incoming', index) + conflictRow(item, 'existing', index);
    }).join('');
    $('backup-conflict-count').textContent = String(conflicts.filter(Boolean).length);
    renderSettingsConflict();
    updateBackupConflictVisibility();
    setupMarquees();
  }

  function removeRestoreConflict(index) {
    var rows = document.querySelectorAll('#backup-conflict-body .conflict-row[data-conflict-id="' + index + '"]');
    Array.prototype.forEach.call(rows, function (row) { row.classList.add('leaving'); });
    setTimeout(function () {
      Array.prototype.forEach.call(rows, function (row) { row.remove(); });
      restoreState.conflicts[index] = null;
      $('backup-conflict-count').textContent = String(restoreState.conflicts.filter(Boolean).length);
      finishRestoreConflictsIfDone();
    }, 260);
  }

  function resolveSettingsConflict(action, button) {
    var conflict = restoreState.settingsConflict;
    if (!conflict) return;
    var buttons = document.querySelectorAll('[data-settings-action]');
    Array.prototype.forEach.call(buttons, function (itemButton) { itemButton.disabled = true; });
    if (action === 'existing') {
      restoreState.settingsConflict = null;
      renderSettingsConflict();
      finishRestoreConflictsIfDone();
      toast('已保留现有站点设置', 'success');
      return;
    }
    withBusy(button, '导入中…', function () {
      return api('/admin/api/restore/settings', {
        method: 'POST',
        body: JSON.stringify({ action: 'backup', settings: conflict.incoming }),
      }).then(function () {
        restoreState.settingsConflict = null;
        renderSettingsConflict();
        var heading = document.querySelector('header h1');
        if (heading) heading.textContent = (conflict.incoming.site_name || '站点') + ' · 管理控制台';
        finishRestoreConflictsIfDone();
        toast('站点设置已恢复', 'success');
      }).catch(function (error) {
        Array.prototype.forEach.call(buttons, function (itemButton) { itemButton.disabled = false; });
        toast(error.message || '站点设置恢复失败', 'error');
      });
    });
  }

  function resolveRestoreConflict(index, action, button) {
    var item = restoreState.conflicts[index];
    if (!item) return;
    var buttons = document.querySelectorAll('#backup-conflict-body [data-restore-id="' + index + '"]');
    Array.prototype.forEach.call(buttons, function (itemButton) { itemButton.disabled = true; });
    if (action === 'existing') {
      toast('已保留现有版本：' + item.code, 'success');
      removeRestoreConflict(index);
      return;
    }
    withBusy(button, '导入中…', function () {
      return api('/admin/api/restore/conflict', {
        method: 'POST',
        body: JSON.stringify({ rule: item.incoming, action: 'backup' }),
      }).then(function () {
        removeRestoreConflict(index);
        toast('已导入备份版本：' + item.code, 'success');
      }).catch(function (error) {
        Array.prototype.forEach.call(buttons, function (itemButton) { itemButton.disabled = false; });
        toast(error.message, 'error');
      });
    });
  }

  function startRestore() {
    if (restoreState.busy || restoreState.finished || !restoreState.data) return;
    var seq = restoreState.seq;
    restoreState.busy = true;
    restoreState.finished = false;
    updateBackupImportButton();
    setBackupError('');
    setBackupProgress(12, '正在校验备份文件…');
    api('/admin/api/restore', {
      method: 'POST',
      timeout: 60000,
      body: JSON.stringify({
        format: restoreState.data.format,
        version: restoreState.data.version,
        rules: restoreState.data.rules,
        stats: restoreState.data.stats,
        settings: restoreState.data.settings,
      }),
    }).then(function (data) {
      if (seq !== restoreState.seq) return;
      restoreState.imported = Number(data.imported) || 0;
      restoreState.finished = true;
      setBackupProgress(100, '导入完成');
      loadRules();
      loadStats();
      var ruleConflicts = Array.isArray(data.conflicts) ? data.conflicts : [];
      restoreState.settingsConflict = data.settingsConflict || null;
      var hasConflicts = ruleConflicts.length > 0 || Boolean(restoreState.settingsConflict);
      if (hasConflicts) {
        renderRestoreConflicts(ruleConflicts);
        var parts = [];
        if (ruleConflicts.length) parts.push(ruleConflicts.length + ' 个重名后缀');
        if (restoreState.settingsConflict) parts.push('站点设置差异');
        toast('已导入 ' + restoreState.imported + ' 条，待处理：' + parts.join('、'), 'error');
      } else {
        $('backup-file-name').textContent = '导入完成：共 ' + restoreState.imported + ' 条记录';
        toast('已导入 ' + restoreState.imported + ' 条记录', 'success');
      }
    }).catch(function (error) {
      if (seq !== restoreState.seq) return;
      restoreState.finished = false;
      setBackupProgress(null);
      setBackupError(error.message || '导入失败');
      toast(error.message || '导入失败', 'error');
    }).finally(function () {
      if (seq !== restoreState.seq) return;
      restoreState.busy = false;
      updateBackupImportButton();
    });
  }

  function openBackup() {
    resetRestoreForm();
    openDialog($('backup-dialog'));
  }


  var mutationLock = false;
  function runMutation(task) {
    if (mutationLock) return Promise.resolve();
    mutationLock = true;
    return Promise.resolve().then(task).finally(function () { mutationLock = false; });
  }

  function deleteOne(rule) {
    askConfirm({
      title: '删除短链',
      message: '确定删除后缀 “' + rule.shortCode + '” 吗？删除后链接立即失效，无法恢复。',
      confirm: '删除'
    }).then(function (ok) {
      if (!ok) return;
      return runMutation(function () {
        return api('/admin/api/rules?code=' + encodeURIComponent(rule.shortCode), { method: 'DELETE' }).then(function (data) {
          state.selected.delete(rule.shortCode);
          toast('已删除 ' + (data.deleted || 1) + ' 条记录', 'success');
          return Promise.all([loadRules(), loadStats()]);
        });
      });
    }).catch(function (error) { toast(error.message, 'error'); });
  }

  function openContentView(index) {
    var rule = state.rows[index];
    if (!rule) return;
    $('content-view-meta').textContent = '后缀 ' + (rule.shortCode || '—')
      + ' · ' + (TYPE_LABELS[rule.type] || rule.type || '未知')
      + ' · ' + String(rule.longUrl || '').length + ' 字符';
    var text = $('content-view-text');
    text.textContent = rule.longUrl || '';
    text.scrollTop = 0;
    text.scrollLeft = 0;
    var dialog = $('content-dialog');
    openDialog(dialog);
  }

  function openEdit(rule) {
    $('edit-code').value = rule.shortCode;
    $('edit-type').value = rule.type || 'link';
    $('edit-long-url').value = rule.longUrl || '';
    $('edit-password').value = rule.password || '';
    $('edit-password').dataset.original = rule.password || '';
    $('edit-access-password').value = rule.accessPassword || '';
    $('edit-access-password').dataset.original = rule.accessPassword || '';
    $('edit-burn').value = String(rule.burnAfterReading) === 'true' ? 'true' : 'false';
    $('edit-expiration').value = rule.expiration && rule.expiration !== 'null'
      ? String(rule.expiration).replace(' ', 'T').slice(0, 16)
      : '';
    $('edit-ip').value = rule.clientIP || '';
    openDialog($('edit-dialog'));
    validateEditFields(false);
  }

  function saveEdit() {
    if (!validateEditFields(true)) {
      toast('请检查输入内容', 'error');
      return;
    }
    var code = $('edit-code').value;
    var longUrl = $('edit-long-url').value;
    var password = $('edit-password').value;
    var accessPassword = $('edit-access-password').value;
    var expirationInput = $('edit-expiration').value;
    var expiration = expirationInput ? expirationInput.replace('T', ' ') + ':00' : '';
    var body = {
      shortCode: code,
      longUrl: longUrl,
      password: password,
      accessPassword: accessPassword,
      burnAfterReading: $('edit-burn').value,
      type: $('edit-type').value,
      expiration: expiration
    };
    var button = $('edit-save');
    withBusy(button, '保存中...', function () {
      return api('/admin/api/rules', { method: 'PUT', body: JSON.stringify(body) }).then(function () {
        $('edit-dialog').close();
        toast('修改已保存', 'success');
        return Promise.all([loadRules(), loadStats()]);
      }).catch(function (error) { toast(error.message, 'error'); });
    });
  }

  function openSettings() {
    var dialog = $('settings-dialog');
    var form = $('settings-form');
    if (!dialog.open) openDialog(dialog);
    form.classList.add('loading');
    form.setAttribute('aria-busy', 'true');
    api('/admin/api/settings').then(function (data) {
      $('set-site-name').value = data.siteName || '';
      $('set-email').value = data.email || '';
      $('set-img').value = data.img || '';
      $('set-show-ip-geo').checked = data.showIpGeo !== false;
      $('set-show-browser').checked = data.showBrowser !== false;
      validateSettingsFields(false);
    }).catch(function (error) {
      toast(error.message, 'error');
    }).finally(function () {
      form.classList.remove('loading');
      form.removeAttribute('aria-busy');
    });
  }

  function saveSettings() {
    if (!validateSettingsFields(true)) {
      toast('请检查站点设置', 'error');
      return;
    }
    var email = $('set-email').value.trim();
    var body = {
      siteName: $('set-site-name').value.trim(),
      email: email,
      img: $('set-img').value.trim(),
      showIpGeo: $('set-show-ip-geo').checked,
      showBrowser: $('set-show-browser').checked
    };
    var button = $('settings-save');
    withBusy(button, '保存中...', function () {
      return api('/admin/api/settings', { method: 'PUT', body: JSON.stringify(body) }).then(function () {
        $('settings-dialog').close();
        toast('站点设置已更新', 'success');
      }).catch(function (error) { toast(error.message, 'error'); });
    });
  }

  function openLogs() {
    openDialog($('logs-dialog'));
    $('log-list').innerHTML = '<div class="empty">加载中…</div>';
    api('/admin/api/logs').then(function (data) {
      var rows = data.logs || [];
      if (!rows.length) {
        $('log-list').innerHTML = '<div class="empty">暂无操作日志</div>';
        return;
      }
      $('log-list').innerHTML = rows.map(function (row) {
        var ip = row.ip
          ? '<a class="code-link" href="/?ip=' + encodeURIComponent(row.ip) + '" target="_blank" rel="noopener" data-action="geo-ip" data-ip="' + esc(row.ip) + '" title="点击查询归属地">' + esc(row.ip) + '</a>'
          : '—';
        return '<div class="log-item">'
          + '<span class="time">' + esc(row.createdAt) + '</span>'
          + '<div class="log-main"><span class="badge info">' + esc(ACTION_LABELS[row.action] || row.action) + '</span>'
          + marqueeHtml('<span class="detail">' + esc(row.detail || '—') + '</span>') + '</div>'
          + '<span class="ip">' + (row.ip ? marqueeHtml(ip) : '—') + '</span>'
          + '</div>';
      }).join('');
      setupMarquees();
    }).catch(function (error) {
      $('log-list').innerHTML = '<div class="empty">' + esc(error.message) + '</div>';
    });
  }

  var geoCache = Object.create(null);
  var geoState = { key: '', kind: 'code', value: '', seq: 0, loading: false };

  function showGeoState(kind, text) {
    $('geo-loading').hidden = kind !== 'loading';
    $('geo-result').hidden = kind !== 'result';
    $('geo-error').hidden = kind !== 'error';
    $('geo-retry').hidden = kind !== 'error';
    if (kind === 'result') $('geo-value').textContent = text;
    if (kind === 'error') $('geo-error').textContent = text;
  }

  function openGeo(value, force, kind) {
    kind = kind === 'ip' ? 'ip' : 'code';
    if (!value) return;
    var key = kind + ':' + value;
    if (!force && geoState.loading && geoState.key === key) return;
    var cached = !force && geoCache[key];
    geoState.key = key;
    geoState.kind = kind;
    geoState.value = value;
    geoState.seq++;
    if (!$('geo-dialog').open) openDialog($('geo-dialog'));
    if (cached) {
      geoState.loading = false;
      showGeoState('result', cached);
      return;
    }
    geoState.loading = true;
    showGeoState('loading');
    var seq = geoState.seq;
    api('/admin/api/ip-geo', {
      method: 'POST',
      timeout: 15000,
      body: JSON.stringify(kind === 'ip' ? { ip: value } : { shortCode: value })
    }).then(function (data) {
      if (seq !== geoState.seq) return;
      geoState.loading = false;
      var geo = (data && data.geo) || '';
      if (geo) {
        geoCache[key] = geo;
        showGeoState('result', geo);
      } else {
        showGeoState('error', '未查询到归属地信息');
      }
    }).catch(function (error) {
      if (seq !== geoState.seq) return;
      geoState.loading = false;
      showGeoState('error', (error && error.message) || '未查询到归属地信息');
    });
  }

  function clearLogs() {
    askConfirm({ title: '清空操作日志', message: '确定清空全部操作日志吗？此操作不可恢复。', confirm: '清空' })
      .then(function (ok) {
        if (!ok) return;
        return runMutation(function () {
          return api('/admin/api/logs', { method: 'DELETE' }).then(function () {
            toast('操作日志已清空', 'success');
            $('log-list').innerHTML = '<div class="empty">暂无操作日志</div>';
          });
        });
      }).catch(function (error) { toast(error.message, 'error'); });
  }

  function setPasswordMessage(text, type) {
    var el = $('password-message');
    el.textContent = text || '';
    el.className = 'form-message ' + (type || '');
    el.hidden = !text;
  }

  function changePassword() {
    setPasswordMessage('', '');
    if (!validatePasswordFields(true)) {
      setPasswordMessage('请检查密码输入', 'error');
      return;
    }
    var current = $('pwd-current').value;
    var next = $('pwd-new').value;
    var button = $('password-save');
    withBusy(button, '提交中...', function () {
      return api('/admin/api/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: current, newPassword: next })
      }).then(function () {
        $('pwd-current').value = '';
        $('pwd-new').value = '';
        $('pwd-confirm').value = '';
        ['pwd-current', 'pwd-new', 'pwd-confirm'].forEach(function (id) {
          setFieldError($(id), id + '-error', '');
        });
        setPasswordMessage('密码已更新，其他设备已退出登录', 'ok');
        toast('密码已更新，其他设备已退出登录', 'success');
      }).catch(function (error) {
        setPasswordMessage(error.message, 'error');
        toast(error.message, 'error');
      });
    });
  }

  function logoutAllDevices() {
    askConfirm({
      title: '退出所有设备',
      message: '将立即撤销当前账号的全部会话，包括这台设备。确定继续吗？',
      confirm: '全部退出'
    }).then(function (ok) {
      if (!ok) return;
      return runMutation(function () {
        return api('/admin/api/logout-all', { method: 'POST' }).then(function () {
          location.href = '/admin-auth';
        });
      });
    }).catch(function (error) { toast(error.message, 'error'); });
  }

  function deleteSelected() {
    var codes = Array.from(state.selected);
    if (!codes.length) return;
    askConfirm({
      title: '批量删除',
      message: '确定删除选中的 ' + codes.length + ' 条短链吗？删除后立即失效，无法恢复。',
      confirm: '全部删除'
    }).then(function (ok) {
      if (!ok) return;
      return runMutation(function () {
        return api('/admin/api/rules/batch-delete', { method: 'POST', body: JSON.stringify({ codes: codes }) }).then(function (data) {
          state.selected.clear();
          toast('已删除 ' + (data.deleted || 0) + ' 条记录', 'success');
          return Promise.all([loadRules(), loadStats()]);
        });
      });
    }).catch(function (error) { toast(error.message, 'error'); });
  }

  function deleteExpired() {
    askConfirm({
      title: '删除过期短链',
      message: '将删除所有已过期的短链，并释放对应后缀。确定继续吗？',
      confirm: '删除过期'
    }).then(function (ok) {
      if (!ok) return;
      return runMutation(function () {
        return api('/admin/api/rules/delete-expired', { method: 'POST' }).then(function (data) {
          toast('已清理 ' + (data.deleted || 0) + ' 条过期短链', 'success');
          return Promise.all([loadRules(), loadStats()]);
        });
      });
    }).catch(function (error) { toast(error.message, 'error'); });
  }

  function bind() {
    $('search').addEventListener('input', function () {
      clearTimeout(bind.searchTimer);
      bind.searchTimer = setTimeout(function () {
        state.q = $('search').value.trim();
        state.page = 1;
        loadRules();
      }, 300);
    });
    $('filter-type').addEventListener('change', function () {
      state.type = this.value;
      state.page = 1;
      loadRules();
    });
    document.querySelectorAll('th[data-sort]').forEach(function (th) {
      th.setAttribute('tabindex', '0');
      function toggleSort() {
        var field = th.getAttribute('data-sort');
        if (state.sort === field) {
          state.order = state.order === 'desc' ? 'asc' : 'desc';
        } else {
          state.sort = field;
          state.order = 'desc';
        }
        updateSortUi();
        sortRowsLocally();
        renderRows();
      }
      th.addEventListener('click', toggleSort);
      th.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggleSort();
        }
      });
    });
    updateSortUi();
    $('page-size').addEventListener('change', function () {
      state.pageSize = Number(this.value) || 10;
      state.page = 1;
      loadRules();
    });
    $('page-first').addEventListener('click', function () { if (state.page > 1) { state.page = 1; loadRules(); } });
    $('page-prev').addEventListener('click', function () { if (state.page > 1) { state.page--; loadRules(); } });
    $('page-next').addEventListener('click', function () { state.page++; loadRules(); });
    $('page-last').addEventListener('click', function () {
      var pages = Math.max(1, Math.ceil(state.total / state.pageSize));
      if (state.page < pages) { state.page = pages; loadRules(); }
    });

    $('btn-select').addEventListener('click', function () {
      state.selectMode = !state.selectMode;
      updateSelectionUi();
      renderRows();
    });
    $('btn-cancel-select').addEventListener('click', function () {
      state.selected.clear();
      updateSelectionUi();
      renderRows();
    });
    $('btn-delete-selected').addEventListener('click', deleteSelected);
    $('btn-delete-expired').addEventListener('click', deleteExpired);
    $('btn-settings').addEventListener('click', openSettings);
    $('btn-logs').addEventListener('click', openLogs);
    $('btn-backup').addEventListener('click', openBackup);
    $('backup-export').addEventListener('click', exportBackup);
    $('backup-import').addEventListener('click', startRestore);
    $('backup-file').addEventListener('change', function () {
      selectBackupFile(this.files && this.files[0]);
    });
    var backupDropzone = $('backup-dropzone');
    backupDropzone.addEventListener('click', function (event) {
      if (event.target === $('backup-file')) return;
      $('backup-file').click();
    });
    backupDropzone.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        $('backup-file').click();
      }
    });
    ['dragenter', 'dragover'].forEach(function (name) {
      backupDropzone.addEventListener(name, function (event) {
        event.preventDefault();
        backupDropzone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach(function (name) {
      backupDropzone.addEventListener(name, function (event) {
        event.preventDefault();
        backupDropzone.classList.remove('dragover');
      });
    });
    backupDropzone.addEventListener('drop', function (event) {
      var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      selectBackupFile(file);
    });
    $('backup-conflict-body').addEventListener('click', function (event) {
      var button = event.target.closest('[data-restore-action]');
      if (!button) return;
      var index = Number(button.getAttribute('data-restore-id'));
      resolveRestoreConflict(index, button.getAttribute('data-restore-action'), button);
    });
    document.querySelectorAll('[data-settings-action]').forEach(function (button) {
      button.addEventListener('click', function () {
        resolveSettingsConflict(button.getAttribute('data-settings-action'), button);
      });
    });
    setupDragScroll($('backup-conflict-wrap'));
    $('content-copy').addEventListener('click', function () {
      var text = $('content-view-text').textContent;
      copyText(text).then(function (ok) {
        toast(ok ? '完整内容已复制' : '复制失败，请手动选择内容', ok ? 'success' : 'error');
      });
    });
    $('backup-dialog').addEventListener('close', function () {
      restoreState.seq++;
    });
    $('btn-refresh').addEventListener('click', function () {
      Promise.all([loadRules(), loadStats()]).then(function () { toast('数据已刷新', 'success'); });
    });
    $('btn-logout').addEventListener('click', function () {
      askConfirm({ title: '退出登录', message: '确定退出当前管理会话吗？', confirm: '退出' }).then(function (ok) {
        if (ok) location.href = '/admin-logout';
      });
    });

    $('select-all').addEventListener('change', function () {
      var checked = this.checked;
      state.rows.forEach(function (rule) {
        if (checked) state.selected.add(rule.shortCode);
        else state.selected.delete(rule.shortCode);
      });
      renderRows();
      updateSelectionUi();
    });

    $('tbody').addEventListener('click', function (event) {
      var longContent = event.target.closest('[data-role="long-content"]');
      if (longContent) {
        openContentView(Number(longContent.getAttribute('data-index')));
        return;
      }
      var button = event.target.closest('[data-action]');
      if (!button) return;
      var index = Number(button.getAttribute('data-index'));
      var rule = state.rows[index];
      if (!rule) return;
      var action = button.getAttribute('data-action');
      if (action === 'copy') {
        copyText(shortUrl(rule.shortCode)).then(function (ok) {
          toast(ok ? '短链已复制：' + shortUrl(rule.shortCode) : '复制失败，请手动复制', ok ? 'success' : 'error');
        });
      } else if (action === 'edit') {
        openEdit(rule);
      } else if (action === 'geo') {
        event.preventDefault();
        openGeo(rule.shortCode);
      } else if (action === 'delete') {
        deleteOne(rule);
      }
    });

    $('tbody').addEventListener('change', function (event) {
      var box = event.target.closest('.row-check');
      if (!box) return;
      if (box.checked) state.selected.add(box.value);
      else state.selected.delete(box.value);
      renderRows();
      updateSelectionUi();
    });

    $('edit-form').addEventListener('submit', function (event) {
      event.preventDefault();
      saveEdit();
    });
    [['edit-long-url', validateEditContent], ['edit-password', validateEditPassword],
      ['edit-access-password', validateEditAccessPassword]].forEach(function (item) {
      var input = $(item[0]);
      input.addEventListener('input', item[1]);
      input.addEventListener('blur', item[1]);
    });
    ['pwd-current', 'pwd-new', 'pwd-confirm'].forEach(function (id) {
      var input = $(id);
      input.addEventListener('input', function () {
        setPasswordMessage('', '');
        validatePasswordFields(false);
      });
      input.addEventListener('blur', function () { validatePasswordFields(false); });
    });
    ['set-site-name', 'set-email', 'set-img'].forEach(function (id) {
      var input = $(id);
      input.addEventListener('input', function () { validateSettingsFields(false); });
      input.addEventListener('blur', function () { validateSettingsFields(false); });
    });
    $('settings-form').addEventListener('submit', function (event) {
      event.preventDefault();
      saveSettings();
    });
    $('password-form').addEventListener('submit', function (event) {
      event.preventDefault();
      changePassword();
    });
    $('logout-all').addEventListener('click', logoutAllDevices);
    $('logs-clear').addEventListener('click', clearLogs);
    $('geo-retry').addEventListener('click', function () {
      openGeo(geoState.value, true, geoState.kind);
    });
    $('log-list').addEventListener('click', function (event) {
      var link = event.target.closest('[data-action="geo-ip"]');
      if (!link) return;
      event.preventDefault();
      openGeo(link.getAttribute('data-ip'), false, 'ip');
    });
    $('geo-dialog').addEventListener('close', function () {
      geoState.seq++;
      geoState.loading = false;
      var active = document.activeElement;
      if (active && active.closest && active.closest('#tbody [data-marquee]')) active.blur();
      setupMarquees();
      Array.prototype.forEach.call(document.querySelectorAll('#tbody .marquee.scrolling'), function (marquee) {
        marquee.classList.add('geo-run');
        marquee.addEventListener('pointerenter', function () {
          marquee.classList.remove('geo-run');
        }, { once: true });
      });
    });

    $('confirm-cancel').addEventListener('click', function () {
      resolveConfirm(false);
      $('confirm-dialog').close();
    });
    $('confirm-ok').addEventListener('click', function () {
      resolveConfirm(true);
      $('confirm-dialog').close();
    });
    $('confirm-dialog').addEventListener('cancel', function () { resolveConfirm(false); });
    $('confirm-dialog').addEventListener('close', function () { resolveConfirm(false); });
    $('confirm-dialog').addEventListener('click', function (event) {
      if (event.target === $('confirm-dialog')) {
        resolveConfirm(false);
        $('confirm-dialog').close();
      }
    });

    document.querySelectorAll('dialog').forEach(function (dialog) {
      dialog.addEventListener('close', unlockPageScroll);
      dialog.addEventListener('click', function (event) {
        if (event.target === dialog) dialog.close();
      });
    });
    document.querySelectorAll('[data-close]').forEach(function (button) {
      button.addEventListener('click', function () {
        var dialog = button.closest('dialog');
        if (dialog) dialog.close();
      });
    });

    var marqueeResizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(marqueeResizeTimer);
      marqueeResizeTimer = setTimeout(setupMarquees, 120);
    });

    var backTop = $('back-top');
    var backTopTicking = false;
    function updateBackTop() {
      backTopTicking = false;
      var show = window.scrollY > 320;
      backTop.classList.toggle('show', show);
      backTop.setAttribute('aria-hidden', show ? 'false' : 'true');
    }
    window.addEventListener('scroll', function () {
      if (backTopTicking) return;
      backTopTicking = true;
      window.requestAnimationFrame(updateBackTop);
    }, { passive: true });
    backTop.addEventListener('click', function () {
      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
    updateBackTop();

    document.addEventListener('keydown', function (event) {
      var typing = event.target && (
        /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) || event.target.isContentEditable
      );
      if (event.key === '/' && !typing && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        $('search').focus();
      }
    });
  }

  bind();
  loadRules();
  loadStats();
}());
</script>
<script>${themeToggleScript()}</script>
</body>
</html>`;
}
