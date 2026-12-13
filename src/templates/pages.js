// page（可调色文本页）与 iframe（套娃页）模板，保持原项目行为
import { escapeHtml } from '../utils.js';

export function pageTemplate(name = '') {
  const title = escapeHtml(name || '内容分享');
  return `<!DOCTYPE html>
<html lang='zh-CN'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>${title}</title>
    <style>
        body, html {
            margin: 0;
            padding: 0;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            background-color: #f0f8ff;
       }
       #container {
            width: 92%;
            height: 92%;
            overflow: auto;
            padding: 5px;
            box-sizing: border-box;
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
        }
        #content {
            font-size: 15px;
            font-weight: 900;
            text-align: left;
            color: black;
            word-break: break-word;
            white-space: pre-wrap;
            margin: 0;
            padding: 0;
        }
        .floating-menu {
            position: fixed;
            top: 50%;
            right: 10px;
            z-index: 1000;
            transform: translateY(-50%);
        }
        .floating-menu button {
            display: block;
            width: 34px;
            height: 34px;
            margin-bottom: 8px;
            cursor: pointer;
            background-color: #fff;
            border: 1px solid #ccc;
            border-radius: 8px;
            text-align: center;
            font-weight: bold;
            transition: background .2s ease, transform .15s ease;
        }
        .floating-menu button:hover { background: #eef4ff; transform: translateY(-1px); }
        .floating-menu button:active { transform: scale(.95); }
        #color-picker {
            position: fixed;
            top: 50%;
            right: -200px;
            width: 150px;
            padding: 10px;
            background-color: white;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
            transition: right 0.3s;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            z-index: 1001;
        }
        #color-picker label {
            margin: 5px 0;
        }
        #color-picker.show {
            right: 0px;
        }
    </style>
</head>
<body>
    <div id='container'>
        <div id='content'>
            {长内容}
        </div>
    </div>

    <div class="floating-menu">
        <button onclick="toggleColorPicker()" title="调色板" aria-label="调色板">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H13a2 2 0 0 1 0-4h3a5 5 0 0 0 0-10h-4Z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="9.5" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/></svg>
        </button>
        <button onclick="adjustFontSize('+')" title="增大字号" aria-label="增大字号">+</button>
        <button onclick="adjustFontSize('-')" title="减小字号" aria-label="减小字号">-</button>
    </div>

    <div id="color-picker">
        <label for="bg-color">选择背景色:</label>
        <input type="color" id="bg-color">
        <label for="font-color">选择字体色:</label>
        <input type="color" id="font-color">
    </div>

    <script>
        function adjustFontSize(direction) {
            var content = document.getElementById('content');
            var currentFontSize = parseInt(window.getComputedStyle(content).fontSize, 10);
            var newFontSize = currentFontSize;
            if (direction === '+') newFontSize += 2;
            else if (direction === '-') newFontSize -= 2;
            content.style.fontSize = newFontSize + 'px';
        }
        function toggleColorPicker() {
            document.getElementById('color-picker').classList.toggle('show');
        }
        document.addEventListener('click', function(event) {
            var colorPicker = document.getElementById('color-picker');
            var target = event.target;
            if (!colorPicker.contains(target) && !target.closest('.floating-menu')) {
                colorPicker.classList.remove('show');
            }
        });
        document.getElementById('bg-color').addEventListener('input', function() {
            document.getElementById('container').style.backgroundColor = this.value;
        });
        document.getElementById('font-color').addEventListener('input', function() {
            document.getElementById('content').style.color = this.value;
        });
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
    <title>${title}</title>
    <style>
        body, html {
            margin: 0;
            padding: 0;
            height: 100%;
            overflow: hidden;
        }
        iframe {
            width: 100%;
            height: 100%;
            border: none;
        }
    </style>
</head>
<body>
    <iframe src="{套娃地址}"></iframe>
</body>
</html>`;
}

/**
 * 在已有 HTML 的 <head> 后插入分享标签；没有 head 时原样返回。
 * 原项目只识别小写 <head>，这里放宽到任意 head 属性。
 */
export function insertOgTags(html, tags) {
  const source = String(html || '');
  if (!tags) return source;
  const match = source.match(/<head[^>]*>/i);
  if (!match || match.index === undefined) return source;
  const at = match.index + match[0].length;
  return source.slice(0, at) + tags + source.slice(at);
}
