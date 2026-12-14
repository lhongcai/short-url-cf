// page（文本分享页）与 iframe（套娃页）模板；文本页默认保持原始行格式，提供复制、字号、换行和配色工具
import { escapeHtml } from '../utils.js';

export function pageTemplate(name = '') {
  const title = escapeHtml(name || '内容分享');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="color-scheme" content="light dark">
    <title>${title}</title>
    <style>
        :root {
            color-scheme: light dark;
            --page-bg: #eef3fb;
            --page-glow-1: rgba(37, 99, 235, .16);
            --page-glow-2: rgba(14, 165, 233, .12);
            --panel: rgba(255, 255, 255, .72);
            --panel-strong: rgba(255, 255, 255, .9);
            --text: #0f172a;
            --muted: #475569;
            --border: rgba(15, 23, 42, .12);
            --accent: #2563eb;
            --accent-soft: rgba(37, 99, 235, .14);
            --on-accent: #ffffff;
            --shadow: 0 1rem 2.6rem rgba(15, 23, 42, .16);
            --code-bg: rgba(255, 255, 255, .62);
            --gutter-bg: rgba(15, 23, 42, .035);
            --gutter-solid: #f7faff;
            --code-font: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
            --toast-bg: rgba(15, 23, 42, .92);
            --toast-text: #f8fafc;
            --content-size: 15px;
        }
        @media (prefers-color-scheme: dark) {
            :root {
                --page-bg: #080d18;
                --page-glow-1: rgba(37, 99, 235, .28);
                --page-glow-2: rgba(14, 165, 233, .16);
                --panel: rgba(15, 23, 42, .62);
                --panel-strong: rgba(15, 23, 42, .88);
                --text: #e2e8f0;
                --muted: #94a3b8;
                --border: rgba(148, 163, 184, .2);
                --accent: #60a5fa;
                --accent-soft: rgba(96, 165, 250, .18);
                --on-accent: #04121f;
                --shadow: 0 1.2rem 3rem rgba(0, 0, 0, .45);
                --code-bg: rgba(2, 6, 23, .45);
                --gutter-bg: rgba(148, 163, 184, .06);
                --gutter-solid: #0a101c;
                --toast-bg: rgba(226, 232, 240, .95);
                --toast-text: #0f172a;
            }
        }
        * { box-sizing: border-box; }
        html, body { margin: 0; min-height: 100%; }
        body {
            min-height: 100vh;
            min-height: 100dvh;
            color: var(--text);
            background-color: var(--page-bg);
            background-image:
                radial-gradient(50rem 30rem at 8% -8%, var(--page-glow-1), transparent 68%),
                radial-gradient(42rem 28rem at 96% 4%, var(--page-glow-2), transparent 70%);
            background-attachment: fixed;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
            -webkit-text-size-adjust: 100%;
        }
        .page {
            width: min(100%, 64rem);
            margin: 0 auto;
            padding: max(.7rem, env(safe-area-inset-top)) .9rem max(1.5rem, env(safe-area-inset-bottom));
        }
        .page.wide { width: min(100%, 96rem); }
        .toolbar {
            position: sticky;
            top: max(.7rem, env(safe-area-inset-top));
            z-index: 20;
            display: flex;
            align-items: center;
            gap: .6rem;
            padding: .45rem .55rem;
            border: 1px solid var(--border);
            border-radius: 1rem;
            background: var(--panel);
            box-shadow: var(--shadow), inset 0 1px 0 rgba(255, 255, 255, .25);
            backdrop-filter: blur(22px) saturate(160%);
            -webkit-backdrop-filter: blur(22px) saturate(160%);
        }
        .toolbar-title {
            margin: 0;
            flex: 1 1 auto;
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            color: var(--muted);
            font-size: .82rem;
            font-weight: 600;
            letter-spacing: .02em;
        }
        .toolbar-actions { display: flex; align-items: center; gap: .3rem; flex: 0 0 auto; margin-left: auto; }
        .tool {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-width: 2.6rem;
            min-height: 2.6rem;
            padding: 0 .6rem;
            border: 1px solid transparent;
            border-radius: .72rem;
            background: transparent;
            color: var(--muted);
            font: inherit;
            font-size: .82rem;
            font-weight: 700;
            cursor: pointer;
            touch-action: manipulation;
            transition: background .18s ease, color .18s ease, border-color .18s ease, transform .12s ease;
        }
        .tool:hover { background: var(--accent-soft); color: var(--text); }
        .tool:active { transform: scale(.94); }
        .tool:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
        .tool[aria-pressed="true"] { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
        .tool:disabled { opacity: .38; cursor: not-allowed; transform: none; }
        .tool svg { width: 1.05rem; height: 1.05rem; }
        .content-shell {
            margin-top: .7rem;
            padding: .35rem;
            overflow: hidden;
            border: 1px solid var(--border);
            border-radius: 1rem;
            background: var(--panel-strong);
            box-shadow: var(--shadow);
            backdrop-filter: blur(18px) saturate(150%);
            -webkit-backdrop-filter: blur(18px) saturate(150%);
        }
        .content-view {
            --code-pad-y: 1.1rem;
            --code-pad-x: 1.2rem;
            min-width: 0;
            overflow: hidden;
            border-radius: .7rem;
            background: var(--code-bg);
        }
        .content-scroll {
            width: 100%;
            min-width: 0;
            min-height: calc(100vh - 9rem);
            min-height: calc(100dvh - 9rem);
            overflow: auto;
            background: transparent;
            scrollbar-width: thin;
            scrollbar-color: var(--border) transparent;
        }
        .content-scroll::-webkit-scrollbar { width: 8px; height: 8px; }
        .content-scroll::-webkit-scrollbar-track { background: transparent; }
        .content-scroll::-webkit-scrollbar-thumb { background: var(--border); border-radius: 99px; }
        .content-scroll:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
        .content-scroll.can-drag { cursor: grab; }
        .content-scroll.dragging { cursor: grabbing; user-select: none; -webkit-user-select: none; }
        @media (pointer: coarse) {
            .content-scroll.can-drag { cursor: auto; }
        }
        /* 每个逻辑行一个 DOM 行：行号和正文处在同一行，折行只会撑高本行，不再依赖两个独立行网格测量对齐 */
        .content-lines {
            /* 整列按最长行定宽，短行也被拉到同宽，横向滚动时短行的行号同样能 sticky 在左侧 */
            width: max-content;
            min-width: 100%;
            min-height: calc(100vh - 9rem);
            min-height: calc(100dvh - 9rem);
            padding: 0;
            color: var(--text);
            font-family: var(--code-font);
            font-size: var(--content-size);
            font-weight: 400;
            line-height: 1.75;
            tab-size: 4;
            font-variant-ligatures: none;
        }
        /* 换行模式必须回到视口宽度，否则 max-content 会让正文不折行 */
        .content-lines.wrap { width: 100%; }
        .content-lines[hidden], #content[hidden] { display: none; }
        .line-row {
            display: flex;
            align-items: stretch;
            width: max-content;
            min-width: 100%;
        }
        .content-lines.wrap .line-row { width: auto; }
        .line-no {
            position: sticky;
            left: 0;
            z-index: 1;
            flex: 0 0 auto;
            width: calc(var(--line-digits, 3) * 1ch + .85rem);
            min-width: 2.6rem;
            padding: 0 .55rem 0 .3rem;
            border-right: 1px solid var(--border);
            /* 行号横向滚动时要盖住从下面滚过的正文，必须用不透明的 --gutter-solid */
            background-color: var(--gutter-solid);
            background-image: linear-gradient(var(--gutter-bg), var(--gutter-bg));
            color: var(--muted);
            font-weight: 400;
            line-height: 1.75;
            font-variant-numeric: tabular-nums;
            text-align: right;
            white-space: pre;
            user-select: none;
            -webkit-user-select: none;
        }
        .line-text {
            display: block;
            flex: 0 0 auto;
            min-height: 1.75em;
            padding: 0 var(--code-pad-x);
            white-space: pre;
            overflow-wrap: normal;
        }
        .content-lines.wrap .line-text {
            flex: 1 1 auto;
            min-width: 0;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
        }
        /* 顶部/底部留白放进首尾行，行号栏背景才能连续覆盖到内容边缘 */
        .line-row:first-child .line-no,
        .line-row:first-child .line-text { padding-top: var(--code-pad-y); }
        .line-row:last-child .line-no,
        .line-row:last-child .line-text { padding-bottom: var(--code-pad-y); }
        .content-lines.lines-off .line-no { display: none; }
        #content {
            margin: 0;
            padding: var(--code-pad-y) var(--code-pad-x);
            min-height: calc(100vh - 9rem);
            min-height: calc(100dvh - 9rem);
            color: var(--text);
            font-family: var(--code-font);
            font-size: var(--content-size);
            font-weight: 400;
            line-height: 1.75;
            tab-size: 4;
            font-variant-ligatures: none;
            white-space: pre;
            overflow-wrap: normal;
        }
        .tip {
            margin: .55rem .2rem 0;
            color: var(--muted);
            font-size: .75rem;
            line-height: 1.6;
        }
        .color-panel {
            position: absolute;
            top: calc(100% + .5rem);
            right: .55rem;
            z-index: 30;
            display: none;
            grid-template-columns: 1fr;
            gap: .55rem;
            width: min(16.5rem, calc(100vw - 1.8rem));
            padding: .75rem;
            border: 1px solid var(--border);
            border-radius: .85rem;
            background: var(--panel-strong);
            box-shadow: var(--shadow);
            backdrop-filter: blur(20px) saturate(160%);
            -webkit-backdrop-filter: blur(20px) saturate(160%);
        }
        .color-panel.open { display: grid; }
        .color-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: .75rem;
            color: var(--muted);
            font-size: .78rem;
            font-weight: 600;
        }
        .color-row input[type="color"] {
            width: 2.75rem;
            height: 2.75rem;
            padding: 0;
            border: 1px solid var(--border);
            border-radius: .5rem;
            background: transparent;
            cursor: pointer;
        }
        .color-reset {
            min-height: 2.75rem;
            border: 1px solid var(--border);
            border-radius: .6rem;
            background: var(--accent-soft);
            color: var(--text);
            font: inherit;
            font-size: .78rem;
            font-weight: 700;
            cursor: pointer;
            transition: background .18s ease, color .18s ease, transform .12s ease;
        }
        .color-reset:hover { background: var(--accent); color: var(--on-accent); }
        .color-reset:active { transform: scale(.97); }
        .back-top {
            position: fixed;
            right: max(1.1rem, env(safe-area-inset-right));
            bottom: max(1.1rem, env(safe-area-inset-bottom));
            z-index: 45;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 2.9rem;
            height: 2.9rem;
            padding: 0;
            border: 1px solid var(--border);
            border-radius: 50%;
            background: var(--panel-strong);
            color: var(--text);
            box-shadow: var(--shadow);
            backdrop-filter: blur(20px) saturate(160%);
            -webkit-backdrop-filter: blur(20px) saturate(160%);
            cursor: pointer;
            visibility: hidden;
            opacity: 0;
            transform: translateY(.55rem) scale(.92);
            pointer-events: none;
            transition: opacity .2s ease, transform .2s ease, background .18s ease, color .18s ease, border-color .18s ease, visibility 0s linear .2s;
        }
        .back-top.show {
            visibility: visible;
            opacity: 1;
            transform: none;
            pointer-events: auto;
            transition: opacity .2s ease, transform .2s ease, background .18s ease, color .18s ease, border-color .18s ease, visibility 0s;
        }
        .back-top:hover { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
        .back-top:active { transform: scale(.94); }
        .back-top:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
        .back-top svg { width: 1.2rem; height: 1.2rem; }
        .toast {
            position: fixed;
            left: 50%;
            bottom: max(1.1rem, env(safe-area-inset-bottom));
            z-index: 50;
            max-width: min(26rem, calc(100vw - 2rem));
            padding: .65rem .95rem;
            border-radius: .7rem;
            background: var(--toast-bg);
            color: var(--toast-text);
            font-size: .82rem;
            font-weight: 700;
            line-height: 1.45;
            text-align: center;
            opacity: 0;
            transform: translate(-50%, .6rem);
            pointer-events: none;
            transition: opacity .18s ease, transform .18s ease;
        }
        .toast.show { opacity: 1; transform: translate(-50%, 0); }
        .sr-only {
            position: absolute;
            width: 1px;
            height: 1px;
            padding: 0;
            margin: -1px;
            overflow: hidden;
            clip: rect(0, 0, 0, 0);
            white-space: nowrap;
            border: 0;
        }
        @media (max-width: 64rem) {
            .tool.only-desktop { display: none; }
        }
        @media (max-width: 42rem) {
            body { background-attachment: scroll; }
            .page { padding-left: .6rem; padding-right: .6rem; }
            .toolbar-title { display: none; }
            .toolbar { gap: .25rem; }
            .toolbar-actions { flex: 1 1 auto; flex-wrap: wrap; justify-content: flex-end; row-gap: .25rem; }
            .tool { min-width: 2.75rem; min-height: 2.75rem; }
            .content-view { --code-pad-y: 1rem; --code-pad-x: 1rem; }
            .line-no {
                width: calc(var(--line-digits, 3) * 1ch + .75rem);
                min-width: 2.35rem;
                padding-right: .45rem;
            }
            .content-lines { min-height: calc(100vh - 8rem); min-height: calc(100dvh - 8rem); }
            .content-scroll { min-height: calc(100vh - 8rem); min-height: calc(100dvh - 8rem); }
            #content { min-height: calc(100vh - 8rem); min-height: calc(100dvh - 8rem); }
        }
        @media (prefers-reduced-motion: reduce) {
            *, *::before, *::after { transition-duration: .01ms !important; animation-duration: .01ms !important; }
        }
    </style>
</head>
<body>
    <div class="page">
        <header class="toolbar">
            <h1 class="toolbar-title">${title}</h1>
            <div class="toolbar-actions">
                <button class="tool" id="copy-btn" type="button" title="复制全部内容" aria-label="复制全部内容">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>
                </button>
                <button class="tool" id="line-btn" type="button" title="隐藏行号" aria-label="隐藏行号" aria-pressed="true">行号</button>
                <button class="tool" id="wrap-btn" type="button" title="开启自动换行" aria-label="切换自动换行" aria-pressed="false">换行</button>
                <button class="tool" id="font-dec" type="button" title="减小字号" aria-label="减小字号">A−</button>
                <button class="tool" id="font-inc" type="button" title="增大字号" aria-label="增大字号">A+</button>
                <button class="tool" id="palette-btn" type="button" title="调色板" aria-label="调色板" aria-expanded="false" aria-controls="color-panel">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H13a2 2 0 0 1 0-4h3a5 5 0 0 0 0-10h-4Z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="9.5" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/></svg>
                </button>
                <button class="tool only-desktop" id="wide-btn" type="button" title="宽屏显示" aria-label="宽屏显示" aria-pressed="false">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>
                </button>
            </div>
            <div class="color-panel" id="color-panel">
                <label class="color-row" for="bg-color">内容背景色
                    <input type="color" id="bg-color" value="#ffffff">
                </label>
                <label class="color-row" for="font-color">文字颜色
                    <input type="color" id="font-color" value="#0f172a">
                </label>
                <button class="color-reset" id="color-reset" type="button">恢复默认</button>
            </div>
        </header>

        <div class="content-shell">
            <div class="content-view">
                <div class="content-scroll" id="content-scroll" tabindex="0" role="region" aria-label="内容">
                    <div class="content-lines" id="content-lines" hidden></div>
                    <pre id="content"><!-- 保留内容开头的换行，pre 会吞掉紧跟开始标签的第一个换行 -->{长内容}</pre>
                </div>
            </div>
        </div>
        <p class="tip">桌面端按住鼠标左键可平移，需要单独选取文字内容时按住 Alt 键即可单独选取文字。</p>
    </div>

    <button class="back-top" id="back-top" type="button" title="回到顶部" aria-label="回到顶部">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>
    </button>

    <div class="toast" id="toast" role="status" aria-live="polite"></div>

    <script>
        (function () {
            'use strict';
            var content = document.getElementById('content');
            var contentView = document.querySelector('.content-view');
            var contentLines = document.getElementById('content-lines');
            var scrollBox = document.getElementById('content-scroll');
            var toastEl = document.getElementById('toast');
            var lineBtn = document.getElementById('line-btn');
            var wrapBtn = document.getElementById('wrap-btn');
            var wideBtn = document.getElementById('wide-btn');
            var backTop = document.getElementById('back-top');
            var pageEl = document.querySelector('.page');
            var wide = false;
            var backTopFrame = 0;
            var paletteBtn = document.getElementById('palette-btn');
            var colorPanel = document.getElementById('color-panel');
            var bgColor = document.getElementById('bg-color');
            var fontColor = document.getElementById('font-color');
            var fontDec = document.getElementById('font-dec');
            var fontInc = document.getElementById('font-inc');
            var toastTimer = 0;
            var fontSize = 15;
            var wrapped = false;
            var linesVisible = true;
            var keySize = 'su_page_font_size';
            var keyWrap = 'su_page_wrap';
            var keyLines = 'su_page_lines';
            var dragPointerId = null;
            var dragStartX = 0;
            var dragStartY = 0;
            var dragStartLeft = 0;
            var dragStartTop = 0;
            var dragStartPageY = 0;
            var dragCanX = false;
            var dragCanY = false;
            var dragCanPageY = false;
            var dragMoved = false;

            function readPref(key, fallback) {
                try {
                    var value = window.localStorage.getItem(key);
                    return value == null ? fallback : value;
                } catch (error) {
                    return fallback;
                }
            }
            function savePref(key, value) {
                try { window.localStorage.setItem(key, String(value)); } catch (error) {}
            }
            function toast(message) {
                toastEl.textContent = message;
                toastEl.classList.add('show');
                window.clearTimeout(toastTimer);
                toastTimer = window.setTimeout(function () {
                    toastEl.classList.remove('show');
                }, 2600);
            }
            function refreshDragCursor() {
                var can = scrollBox.scrollWidth > scrollBox.clientWidth + 1
                    || scrollBox.scrollHeight > scrollBox.clientHeight + 1
                    || document.documentElement.scrollHeight > window.innerHeight + 1;
                scrollBox.classList.toggle('can-drag', can);
            }
            function splitLines(text) {
                var lines = [];
                var lineStart = 0;
                for (var pos = 0; pos < text.length; pos++) {
                    var code = text.charCodeAt(pos);
                    // 浏览器会把 CR、CRLF、FF、NEL、LS、PS 都当作分段换行，行号也必须按这些边界拆分
                    if (code === 10 || code === 13 || code === 12 || code === 0x85 || code === 0x2028 || code === 0x2029) {
                        lines.push(text.slice(lineStart, pos));
                        if (code === 13 && text.charCodeAt(pos + 1) === 10) pos++;
                        lineStart = pos + 1;
                    }
                }
                lines.push(text.slice(lineStart));
                return lines;
            }
            function buildLines() {
                if (!content || !contentLines) return;
                var lines = splitLines(content.textContent || '');
                contentLines.style.setProperty('--line-digits', String(lines.length).length);
                var fragment = document.createDocumentFragment();
                for (var i = 0; i < lines.length; i++) {
                    var row = document.createElement('div');
                    row.className = 'line-row';
                    var number = document.createElement('span');
                    number.className = 'line-no';
                    number.setAttribute('aria-hidden', 'true');
                    number.textContent = String(i + 1);
                    var text = document.createElement('span');
                    text.className = 'line-text';
                    text.textContent = lines[i];
                    row.appendChild(number);
                    row.appendChild(text);
                    fragment.appendChild(row);
                }
                contentLines.textContent = '';
                contentLines.appendChild(fragment);
                contentLines.hidden = false;
                // 原始 pre 只作为复制来源和 JS 失效时的回退，不再参与行号布局
                content.hidden = true;
                refreshDragCursor();
            }
            function applyFontSize(value) {
                fontSize = Math.max(12, Math.min(30, value));
                (contentView || content).style.setProperty('--content-size', fontSize + 'px');
                fontDec.disabled = fontSize <= 12;
                fontInc.disabled = fontSize >= 30;
                savePref(keySize, fontSize);
                refreshDragCursor();
            }
            function applyWrap(on) {
                wrapped = !!on;
                if (contentLines) contentLines.classList.toggle('wrap', wrapped);
                wrapBtn.setAttribute('aria-pressed', wrapped ? 'true' : 'false');
                wrapBtn.title = wrapped ? '当前自动换行，点击关闭换行' : '当前不换行，点击开启换行';
                savePref(keyWrap, wrapped ? '1' : '0');
                refreshDragCursor();
            }
            // 行号由独立按钮控制，开启自动换行时不再自动隐藏
            function applyLines(on) {
                linesVisible = !!on;
                if (contentLines) contentLines.classList.toggle('lines-off', !linesVisible);
                if (lineBtn) {
                    var label = linesVisible ? '隐藏行号' : '显示行号';
                    lineBtn.setAttribute('aria-pressed', linesVisible ? 'true' : 'false');
                    lineBtn.title = label;
                    lineBtn.setAttribute('aria-label', label);
                }
                savePref(keyLines, linesVisible ? '1' : '0');
                refreshDragCursor();
            }
            function applyWide(on) {
                wide = !!on;
                if (pageEl) pageEl.classList.toggle('wide', wide);
                if (wideBtn) {
                    var label = wide ? '退出宽屏' : '宽屏显示';
                    wideBtn.setAttribute('aria-pressed', wide ? 'true' : 'false');
                    wideBtn.title = label;
                    wideBtn.setAttribute('aria-label', label);
                }
                refreshDragCursor();
            }
            function updateBackTop() {
                if (!backTop || backTopFrame) return;
                backTopFrame = window.requestAnimationFrame(function () {
                    backTopFrame = 0;
                    var scrolled = window.scrollY || document.documentElement.scrollTop || 0;
                    backTop.classList.toggle('show', scrolled > Math.max(360, window.innerHeight * 0.6));
                });
            }
            function setupDragScroll() {
                scrollBox.addEventListener('pointerdown', function (event) {
                    if (event.pointerType !== 'mouse' || event.button !== 0 || event.altKey) return;
                    if (event.target === scrollBox) return;
                    if (event.target && event.target.closest && event.target.closest('button, a, input, select, textarea, label')) return;
                    var rect = scrollBox.getBoundingClientRect();
                    if (event.clientX - rect.left >= scrollBox.clientWidth || event.clientY - rect.top >= scrollBox.clientHeight) return;
                    var canX = scrollBox.scrollWidth > scrollBox.clientWidth + 1;
                    var canY = scrollBox.scrollHeight > scrollBox.clientHeight + 1;
                    var canPageY = !canY && document.documentElement.scrollHeight > window.innerHeight + 1;
                    if (!canX && !canY && !canPageY) return;
                    dragPointerId = event.pointerId;
                    dragStartX = event.clientX;
                    dragStartY = event.clientY;
                    dragStartLeft = scrollBox.scrollLeft;
                    dragStartTop = scrollBox.scrollTop;
                    dragStartPageY = window.scrollY || 0;
                    dragCanX = canX;
                    dragCanY = canY;
                    dragCanPageY = canPageY;
                    dragMoved = false;
                    try {
                        if (scrollBox.setPointerCapture) scrollBox.setPointerCapture(dragPointerId);
                    } catch (error) {}
                });

                scrollBox.addEventListener('pointermove', function (event) {
                    if (dragPointerId === null || event.pointerId !== dragPointerId) return;
                    var dx = event.clientX - dragStartX;
                    var dy = event.clientY - dragStartY;
                    if (!dragMoved && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
                        dragMoved = true;
                        scrollBox.classList.add('dragging');
                        // 开始平移后清掉可能已经产生的文本选区，避免拖动时页面闪蓝
                        try {
                            var selection = window.getSelection();
                            if (selection) selection.removeAllRanges();
                        } catch (error) {}
                    }
                    if (!dragMoved) return;
                    if (dragCanX) scrollBox.scrollLeft = dragStartLeft - dx;
                    if (dragCanY) scrollBox.scrollTop = dragStartTop - dy;
                    else if (dragCanPageY) window.scrollTo(window.scrollX || 0, dragStartPageY - dy);
                    event.preventDefault();
                });

                function finishDrag() {
                    if (dragPointerId === null) return;
                    var activeId = dragPointerId;
                    dragPointerId = null;
                    try {
                        if (scrollBox.hasPointerCapture && scrollBox.hasPointerCapture(activeId)) {
                            scrollBox.releasePointerCapture(activeId);
                        }
                    } catch (error) {}
                    scrollBox.classList.remove('dragging');
                    dragMoved = false;
                }
                scrollBox.addEventListener('pointerup', finishDrag);
                scrollBox.addEventListener('pointercancel', finishDrag);
                scrollBox.addEventListener('lostpointercapture', finishDrag);
                scrollBox.addEventListener('dragstart', function (event) {
                    // 拖动已选中的文字时不要触发浏览器拖放，保持平移手感
                    if (dragPointerId !== null) event.preventDefault();
                });
                window.addEventListener('resize', refreshDragCursor);
                if (window.ResizeObserver) {
                    new ResizeObserver(refreshDragCursor).observe(contentLines || content);
                }
                refreshDragCursor();
            }
            function fallbackCopy(text) {
                var area = document.createElement('textarea');
                area.value = text;
                area.setAttribute('readonly', '');
                area.style.position = 'fixed';
                area.style.top = '0';
                area.style.left = '-9999px';
                area.style.opacity = '0';
                document.body.appendChild(area);
                area.select();
                area.setSelectionRange(0, area.value.length);
                var ok = false;
                try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
                document.body.removeChild(area);
                return ok;
            }
            function copyAll() {
                var text = content.textContent || '';
                if (!text) { toast('没有可复制的内容'); return; }
                if (fallbackCopy(text)) { toast('已复制全部内容'); return; }
                if (navigator.clipboard && window.isSecureContext) {
                    navigator.clipboard.writeText(text).then(function () {
                        toast('已复制全部内容');
                    }, function () {
                        toast('复制失败，请手动选择文本');
                    });
                    return;
                }
                toast('复制失败，请手动选择文本');
            }
            document.getElementById('copy-btn').addEventListener('click', copyAll);
            if (lineBtn) lineBtn.addEventListener('click', function () { applyLines(!linesVisible); });
            wrapBtn.addEventListener('click', function () { applyWrap(!wrapped); });
            if (wideBtn) wideBtn.addEventListener('click', function () { applyWide(!wide); });
            fontDec.addEventListener('click', function () { applyFontSize(fontSize - 2); });
            fontInc.addEventListener('click', function () { applyFontSize(fontSize + 2); });
            paletteBtn.addEventListener('click', function (event) {
                event.stopPropagation();
                var open = colorPanel.classList.toggle('open');
                paletteBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            });
            colorPanel.addEventListener('click', function (event) { event.stopPropagation(); });
            document.addEventListener('click', function () {
                colorPanel.classList.remove('open');
                paletteBtn.setAttribute('aria-expanded', 'false');
            });
            bgColor.addEventListener('input', function () {
                scrollBox.style.background = this.value;
                if (contentLines) contentLines.style.setProperty('--gutter-solid', this.value);
            });
            fontColor.addEventListener('input', function () {
                if (contentLines) contentLines.style.color = this.value;
            });
            document.getElementById('color-reset').addEventListener('click', function () {
                scrollBox.style.background = '';
                if (contentLines) {
                    contentLines.style.color = '';
                    contentLines.style.removeProperty('--gutter-solid');
                }
                bgColor.value = '#ffffff';
                fontColor.value = '#0f172a';
                toast('已恢复默认配色');
            });
            document.addEventListener('keydown', function (event) {
                if (event.key === 'Escape') {
                    colorPanel.classList.remove('open');
                    paletteBtn.setAttribute('aria-expanded', 'false');
                }
            });
            if (backTop) {
                backTop.addEventListener('click', function () {
                    var reduce = false;
                    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (error) {}
                    window.scrollTo({ top: 0, left: 0, behavior: reduce ? 'auto' : 'smooth' });
                });
                window.addEventListener('scroll', updateBackTop, { passive: true });
                window.addEventListener('resize', updateBackTop);
                window.addEventListener('pageshow', updateBackTop);
                window.addEventListener('load', updateBackTop);
            }
            buildLines();
            setupDragScroll();
            applyWide(false);
            updateBackTop();
            var savedSize = Number(readPref(keySize, '15'));
            applyFontSize(Number.isFinite(savedSize) ? savedSize : 15);
            applyLines(readPref(keyLines, '1') === '1');
            applyWrap(readPref(keyWrap, '0') === '1');
            refreshDragCursor();
        }());
    </script>
</body>
</html>`;
}

export function iframeTemplate(name = '') {
  const title = escapeHtml(name || '内容分享');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="ie=edge">
    <meta name="color-scheme" content="dark light">
    <title>${title}</title>
    <style>
        body, html {
            margin: 0;
            padding: 0;
            height: 100%;
            overflow: hidden;
            background: #0b1120;
        }
        iframe {
            display: block;
            width: 100%;
            height: 100%;
            border: none;
        }
    </style>
</head>
<body>
    <iframe src="{套娃地址}" title="嵌入页面" allowfullscreen></iframe>
</body>
</html>`;
}

export function insertOgTags(html, tags) {
  const source = String(html || '');
  if (!tags) return source;
  const match = source.match(/<head[^>]*>/i);
  if (!match || match.index === undefined) return source;
  const at = match.index + match[0].length;
  return source.slice(0, at) + tags + source.slice(at);
}
