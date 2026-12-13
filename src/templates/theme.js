// 跨页面主题：localStorage 保存明确选择，未保存时跟随系统
export const THEME_STORAGE_KEY = 'su_theme';

/** 放在 <head> 里尽早执行，避免首屏先亮后暗的闪烁 */
export function themeHeadScript() {
  return `(function(){try{var k='${THEME_STORAGE_KEY}';var s=localStorage.getItem(k);var t=(s==='light'||s==='dark')?s:(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){var d=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.setAttribute('data-theme',d);}})();`;
}

/** 主题按钮：日间显示月亮（点击切到黑夜），黑夜显示太阳（点击切到日间） */
export function themeToggleMarkup(id = 'theme-toggle', extraClass = '') {
  const cls = extraClass ? `theme-toggle ${extraClass}` : 'theme-toggle';
  return `<button class="${cls}" id="${id}" type="button" title="切换主题" aria-label="切换主题">
      <svg class="theme-icon theme-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/></svg>
      <svg class="theme-icon theme-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 7.5 7.5 0 1 0 20 14.5Z"/></svg>
    </button>`;
}

/** 页面底部执行：点击切换并保存，未保存时跟随系统，更新其它标签页 */
export function themeToggleScript() {
  return `(function(){var k='${THEME_STORAGE_KEY}';var root=document.documentElement;function saved(){try{var v=localStorage.getItem(k);return v==='light'||v==='dark'?v:'';}catch(e){return '';}}function system(){return window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}function apply(theme,save){root.setAttribute('data-theme',theme);try{if(save)localStorage.setItem(k,theme);}catch(e){}}function syncLabel(){var btn=document.getElementById('theme-toggle');if(!btn)return;var dark=root.getAttribute('data-theme')==='dark';var text=dark?'切换到日间模式':'切换到黑夜模式';btn.setAttribute('title',text);btn.setAttribute('aria-label',text);}var btn=document.getElementById('theme-toggle');if(btn){btn.addEventListener('click',function(){apply(root.getAttribute('data-theme')==='dark'?'light':'dark',true);syncLabel();});}var mq=window.matchMedia?window.matchMedia('(prefers-color-scheme: dark)'):null;if(mq){var onChange=function(){if(!saved()){apply(system(),false);syncLabel();}};if(mq.addEventListener)mq.addEventListener('change',onChange);else if(mq.addListener)mq.addListener(onChange);}window.addEventListener('storage',function(e){if(e.key!==k)return;var v=e.newValue;apply(v==='light'||v==='dark'?v:system(),false);syncLabel();});syncLabel();})();`;
}
