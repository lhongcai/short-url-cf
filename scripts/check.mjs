// 无依赖自检：语法、模板、认证哈希与关键工具函数
// 运行：node scripts/check.mjs
import assert from 'node:assert/strict';
import {
  bjDate,
  bjDateTime,
  addMinutes,
  normalizeExpiration,
  cssUrl,
  escapeHtml,
  parseUA,
  badgeSvg,
  isValidIp,
  isSameOriginRequest,
  clientIp,
  lookupIpGeo,
} from '../src/utils.js';
import { hashNewPassword, verifyPassword, loginAttemptKeys, sha256Base64Url, randomToken } from '../src/auth.js';
import { renderHome } from '../src/templates/home.js';
import { renderLogin } from '../src/templates/login.js';
import { renderAdmin } from '../src/templates/admin.js';
import { renderAccess } from '../src/templates/access.js';
import { pageTemplate, iframeTemplate, insertOgTags } from '../src/templates/pages.js';
import { appHeadMeta, socialMeta } from '../src/templates/meta.js';
import { bgSvg, faviconSvg, ogSvg, binaryAsset, maskIconSvg, buildManifest } from '../src/assets.js';
import { qrSvg } from '../src/qr.js';
import { d1IdIsSet, parseD1Config, patchDatabaseId } from './prepare-d1.mjs';

let checks = 0;
function ok(condition, message) {
  assert.ok(condition, message);
  checks++;
}

// 北京时间与过期格式
const now = new Date('2026-12-12T12:00:00Z');
ok(bjDate(now) === '2026-12-12', '北京时间日期应为 2026-12-12');
ok(bjDateTime(now) === '2026-12-12 20:00:00', '北京时间应为 20:00:00');
ok(addMinutes(60, now.getTime()) === '2026-12-12 21:00:00', '过期时间应增加 60 分钟');
ok(normalizeExpiration('2026-12-12T20:00:00.000Z') === '2026-12-12 20:00:00', '应兼容带 T 的时间');
ok(normalizeExpiration('null') === '', 'null 应视为永久');
ok(normalizeExpiration('bad') === '', '非法时间应返回空');

// CSS url 注入与 HTML 转义
ok(cssUrl("https://x.test/a'b.png") === "https://x.test/a\\'b.png", 'CSS url 应转义单引号');
ok(cssUrl('') === '/bg.svg', '空背景应回退内置背景');
ok(cssUrl('</style><script>alert(1)</script>') === '/bg.svg', 'CSS 注入应被拒绝');
ok(cssUrl('javascript:alert(1)') === '/bg.svg', '非图片协议应被拒绝');
ok(escapeHtml('<script>') === '&lt;script&gt;', 'HTML 应转义');
// 203.0.113.0/24 与 2001:db8::/32 是文档保留地址，仅用于测试
ok(isValidIp('203.0.113.10') && !isValidIp('999.1.1.1') && isValidIp('2001:db8::1'), 'IP 校验应区分 IPv4/IPv6');
ok(clientIp({ headers: new Headers({ 'CF-Connecting-IP': '2001:db8::10' }) }) === '2001:db8::10', 'IPv6 客户端地址应原样保留');
ok(clientIp({ headers: new Headers({ 'X-Forwarded-For': '2001:db8::11, 203.0.113.10' }) }) === '2001:db8::11', '无 CF 头时应保留转发链首项 IPv6');

// 归属地：主接口空/失败时按顺序回退，ip258 需兼容 IPv4/IPv6 的不同字段名
const realFetch = globalThis.fetch;
let primaryCalls = 0;
let primaryGeo = '';
try {
  globalThis.fetch = async () => {
    primaryCalls++;
    return { ok: true, json: async () => ({ code: 200, data: { country: '示例国', province: '示例省', city: '示例市', isp: '示例运营商', scene: '示例标签' } }) };
  };
  primaryGeo = await lookupIpGeo('203.0.113.10');
} finally {
  globalThis.fetch = realFetch;
}
ok(primaryGeo === '示例国-示例省-示例市 示例运营商 示例标签' && primaryCalls === 1, '百度有结果时应直接返回，不再回退');

let geoCalls = 0;
let fallbackGeo = '';
try {
  globalThis.fetch = async () => {
    geoCalls++;
    if (geoCalls === 1) return { ok: true, json: async () => ({ code: 200, data: { country: '', province: '', city: '', isp: '' } }) };
    if (geoCalls === 2) return { ok: true, json: async () => ({ code: 403 }) };
    return { ok: true, json: async () => ({ code: 200, data: { country: '示例国', province: '示例省', city: '示例市', district: '示例区' } }) };
  };
  fallbackGeo = await lookupIpGeo('2001:db8::10');
} finally {
  globalThis.fetch = realFetch;
}
ok(fallbackGeo === '示例国-示例省-示例市-示例区' && geoCalls === 3, '归属地主接口失败应回退并拼接省市区');

let ipdcCalls = 0;
let ipdcGeo = '';
try {
  globalThis.fetch = async () => {
    ipdcCalls++;
    if (ipdcCalls === 1) return { ok: true, json: async () => ({ code: 200, data: { country: '', province: '', city: '', isp: '' } }) };
    return { ok: true, json: async () => ({ code: 200, data: { country: '示例国', province: '示例省', city: '示例市', isp: '示例运营商' } }) };
  };
  ipdcGeo = await lookupIpGeo('203.0.113.10');
} finally {
  globalThis.fetch = realFetch;
}
ok(ipdcGeo === '示例国-示例省-示例市 示例运营商' && ipdcCalls === 2, '百度为空时应回退到 ipdatacloud 并拼接地区与运营商');

let failedGeo = '未执行';
try {
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ code: 403 }) });
  failedGeo = await lookupIpGeo('203.0.113.10');
} finally {
  globalThis.fetch = realFetch;
}
ok(failedGeo === '', '归属地全部失败时应返回空串');

// UA 解析顺序（Edge 不能被识别成 Chrome）
// UA 解析：使用内置 ua-parser-js，系统、浏览器、设备分别拼接
const edgeUA = parseUA('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36 Edg/120.0');
ok(edgeUA.browser.startsWith('Edge') && edgeUA.os === 'Windows 10', 'Edge / Windows 10 识别');
ok(edgeUA.engine.startsWith('Blink') && edgeUA.cpu === 'amd64' && edgeUA.deviceType === '', '桌面 UA 应识别引擎和 CPU');
const iphoneUA = parseUA('Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1');
ok(iphoneUA.os.startsWith('iOS') && iphoneUA.device.includes('iPhone'), 'iPhone / iOS 识别');
ok(iphoneUA.engine.startsWith('WebKit') && iphoneUA.deviceType === 'mobile', '移动设备应识别引擎和设备类型');
const firefoxUA = parseUA('Mozilla/5.0 (Windows NT 6.1; Win64; x64; rv:109.0) Gecko/20100101 Firefox/115.0');
ok(firefoxUA.os === 'Windows 7' && firefoxUA.browser.startsWith('Firefox'), 'Firefox / Windows 7 识别');

// 同源校验：正常同源、代理改写 Host、跨站与 null 来源
function makeOriginRequest(headers) {
  return new Request('https://s.example.com/admin-auth', { method: 'POST', headers });
}
ok(isSameOriginRequest(makeOriginRequest({ Origin: 'https://s.example.com' })), '同源登录应放行');
ok(isSameOriginRequest(makeOriginRequest({ Origin: 'https://public.example.com', 'X-Forwarded-Host': 'public.example.com' })), '代理转发 Host 时应放行');
ok(isSameOriginRequest(makeOriginRequest({ Origin: 'https://proxy.example.com', 'Sec-Fetch-Site': 'same-origin' })), '浏览器标记 same-origin 时应放行');
ok(isSameOriginRequest(makeOriginRequest({ Origin: 'https://proxy.example.com', Referer: 'https://s.example.com/admin-auth' })), 'Referer 同源时应放行');
ok(!isSameOriginRequest(makeOriginRequest({ Origin: 'https://evil.test' })), '跨站登录应拒绝');
ok(!isSameOriginRequest(makeOriginRequest({ Origin: 'null' })), 'null 来源应拒绝');
ok(isSameOriginRequest(makeOriginRequest({ Origin: 'null', 'Sec-Fetch-Site': 'same-origin' })), '预览环境的 same-origin null 来源应放行');

// 徽章 SVG 转义
const badge = badgeSvg('IP', '<坏&>');
ok(badge.includes('&lt;坏&amp;&gt;'), '徽章文字应转义');
ok(badge.startsWith('<svg'), '徽章应为 SVG');
ok(badge.includes('textLength='), '徽章应使用 badge-maker 的宽度布局');

// 认证：PBKDF2 加盐哈希、错误密码、会话令牌
const env = { PBKDF2_ITERATIONS: '10000', ADMIN_USERNAME: 'admin', ADMIN_PASSWORD: 'admin' };
const first = await hashNewPassword(env, 'S3cure-pass');
const second = await hashNewPassword(env, 'S3cure-pass');
ok(first.salt !== second.salt, '每次哈希应使用不同盐');
const user = { username: 'admin', password_hash: first.passwordHash, salt: first.salt, iterations: first.iterations };
ok(await verifyPassword(env, user, 'S3cure-pass'), '正确密码应通过');
ok(!(await verifyPassword(env, user, 'wrong-pass')), '错误密码应拒绝');
ok(!(await verifyPassword(env, null, 'S3cure-pass')), '不存在的账号应拒绝');
ok(loginAttemptKeys('203.0.113.10', 'Admin')[0] === 'ip:203.0.113.10', '限流 IP key');
ok(loginAttemptKeys('203.0.113.10', 'Admin')[1] === 'user:admin', '限流用户 key 应小写');
const token = randomToken();
ok(token.length >= 40, '会话令牌应有足够长度');
const digest = await sha256Base64Url(token);
ok(digest !== token && digest.length >= 40, '数据库应存令牌摘要');

// 首页：无外链 CDN、替换邮箱/背景，且不渲染统计
const home = renderHome({
  siteName: '简短分享',
  email: 'owner@example.com',
  img: '/bg.svg',
  origin: 'https://s.example.com',
});
ok(!home.includes('cdnjs') && !home.includes('bootstrap'), '首页不应依赖外部 CDN');
ok(home.includes("url('/bg.svg')"), '背景应替换');
ok(home.includes('owner@example.com') && home.includes('联系站长：'), '邮箱应替换并以“联系站长”展示');
ok(home.includes('class="footer-badges"') && home.includes('src="/?id=svg"') && home.includes('src="/?id=ua"'),
  '首页页脚默认显示 IP 归属地和浏览器徽章');
const homeNoIpBadge = renderHome({
  siteName: '简短分享',
  email: '',
  img: '/bg.svg',
  origin: 'https://s.example.com',
  showIpGeo: false,
  showBrowser: true,
});
ok(!homeNoIpBadge.includes('src="/?id=svg"') && homeNoIpBadge.includes('src="/?id=ua"'),
  '关闭 IP 归属地开关后只保留浏览器徽章');
const homeNoUaBadge = renderHome({
  siteName: '简短分享',
  email: '',
  img: '/bg.svg',
  origin: 'https://s.example.com',
  showIpGeo: true,
  showBrowser: false,
});
ok(homeNoUaBadge.includes('src="/?id=svg"') && !homeNoUaBadge.includes('src="/?id=ua"'),
  '关闭浏览器开关后只保留 IP 归属地徽章');
ok(home.includes('radial-gradient') && home.includes('has-custom-bg'), '日间默认背景应使用彩色渐变并保留自定义背景分支');
ok(home.includes('id="help-toggle"') && home.includes('id="help-dialog"')
  && home.includes('data-help-tab="curl"') && home.includes('curl -Lk')
  && home.includes('json_data=$(printf') && home.includes('https://s.example.com/api')
  && home.includes('CURLOPT_SSL_VERIFYPEER'), '首页应提供使用帮助、语言标签和当前域名的 API 示例');
ok(home.includes('id="history-toggle"') && home.includes('id="history-dialog"')
  && home.includes('id="history-list"') && home.includes('HISTORY_LIMIT = 40')
  && home.includes('localStorage') && home.includes('history-card')
  && home.includes('historyRecords.unshift(record)') && home.includes('data.URL_NAME'),
  '首页应提供本地历史记录入口、日期分组和最多 40 条限制');
ok(!home.includes('后缀已使用') && !home.includes('总转址数'), '首页不应渲染统计，避免每次打开查询 D1');
const homeNoEmail = renderHome({ siteName: '简短分享', email: '', img: '/bg.svg', origin: 'https://s.example.com' });
ok(!homeNoEmail.includes('mailto:') && !homeNoEmail.includes('class="contact"'), '邮箱为空时首页不应展示联系信息');
ok(home.includes('custom-select-trigger') && home.includes('custom-select-menu'), '首页应使用自定义下拉样式而非系统下拉');
ok(home.includes('id="accessPassword"') && home.includes('theme-toggle'), '首页应包含访问密码输入框与主题按钮');
ok(home.includes('name="viewport"') && home.includes('max-width: 576px'), '应包含移动端适配');
ok(home.includes('/og.jpg') && home.includes('twitter:card') && home.includes('apple-touch-icon') && home.includes('/site.webmanifest'), '首页应带完整 OG、图标与 PWA 标签');
ok(home.includes('application/ld+json') && home.includes('"@type":"WebSite"'), '首页应带结构化数据');
ok(home.includes('userInput-error') && home.includes('maxlength="100000"') && home.includes('expirationCustom-error'), '首页输入应有实时长度提示和最大长度');

// 后台：新界面、功能入口、无旧版朴素样式
const admin = renderAdmin({ siteName: '简短分享' });
ok(!home.includes('type="password"') && !admin.includes('type="password"')
  && home.includes('id="password"') && admin.includes('id="edit-password"')
  && admin.includes('id="pwd-current"'), '首页与后台密码输入框应固定明文显示');
ok(admin.includes('管理控制台') && admin.includes('账号安全'), '后台应为新控制台且含账号安全');
ok(admin.includes('删除过期') && admin.includes('多选') && admin.includes('操作日志'), '后台功能入口应齐全');
ok(admin.includes('访问密码') && admin.includes('edit-access-password'), '后台应展示并编辑访问密码');
ok(admin.includes('后缀密码') && !admin.includes('data-field="password"') && !admin.includes('data-field="accessPassword"'), '表格密码列应默认明文且没有眼睛按钮');
ok(admin.includes('data-action="geo-ip"'), '操作日志 IP 应可点击查询归属地');
ok(admin.includes('thead th + th, tbody td + td') && admin.includes('--table-bg'), '表格应有垂直分隔线和独立背景');
ok(!admin.includes('id="sort"') && !admin.includes('sort-order') && admin.includes('data-sort="code"'), '排序标识应放在表头并移除工具栏箭头按钮');
ok(admin.includes('form-stack') && admin.includes('password-message'), '修改密码应逐行排列并有结果提示');
ok(admin.includes('pwd-confirm-error') && admin.includes('edit-long-url-error') && admin.includes('set-email-error'), '后台模态输入应有实时校验提示');
ok(admin.includes('id="set-show-ip-geo" type="checkbox" role="switch"')
  && admin.includes('aria-describedby="set-show-ip-geo-desc" checked>')
  && admin.includes('id="set-show-browser" type="checkbox" role="switch"')
  && admin.includes('aria-describedby="set-show-browser-desc" checked>')
  && admin.includes("showIpGeo: $('set-show-ip-geo').checked")
  && admin.includes("showBrowser: $('set-show-browser').checked"),
  '后台站点设置应提供两个默认开启的页脚徽章开关并提交状态');
ok(admin.includes('id="back-top"'), '后台应提供动态回到顶部按钮');
ok(admin.includes('--dialog-head-bg: linear-gradient') && admin.includes('scrollbar-gutter: stable')
  && admin.includes('.toolbar .btn#btn-select') && admin.includes('.settings-form.loading'),
  '后台弹窗标题应使用彩色玻璃背景，滚动条应预留空间，多选按钮应有背景');
ok(admin.includes('#rules-table { min-width: 1200px; table-layout: fixed; }')
  && admin.includes('#rules-table tbody td::before { content: none; display: none; }'),
  '移动端表格应保持表格布局并支持横向滚动');
ok(admin.includes('function sortRowsLocally') && admin.includes('sortRowsLocally();')
  && admin.includes('function lastUpdateInfo') && admin.includes("badge ' + lastUpdate.cls"),
  '表头排序应在本地完成，最后更新时间应使用徽章');
ok(admin.includes('#log-list [data-marquee]') && admin.includes('log-main')
  && admin.includes('.log-item .detail { white-space: nowrap;'),
  '操作日志超长内容应使用跑马灯且禁止换行');
ok(admin.includes('id="btn-backup"') && admin.includes('id="backup-dialog"')
  && admin.includes('id="backup-file"') && admin.includes('#backup-conflict-body [data-marquee]')
  && admin.includes('id="backup-conflict-wrap"') && admin.includes('function setupDragScroll')
  && admin.includes("setupDragScroll($('backup-conflict-wrap'))")
  && admin.includes('id="backup-settings-diff"') && admin.includes('data-settings-action="backup"')
  && admin.includes('if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(date))')
  && admin.includes('if (!/\\.json$/i.test(file.name))'),
  '控制台应提供备份恢复入口、设置差异、冲突跑马灯、拖拽滚动和正确的文件名校验');
ok(admin.includes('id="content-dialog"') && admin.includes('data-role="long-content"')
  && admin.includes('id="content-copy"') && admin.includes('white-space: pre; overflow-wrap: normal;')
  && !admin.includes('data-role="longtext"'),
  '长链接表格应省略显示、取消展开收起，并支持完整内容弹窗与复制');
ok(admin.includes('theme-toggle') && admin.includes('su_theme'), '后台应支持主题切换');
ok(admin.includes('账号安全'), '后台应提供账号安全入口');
ok(home.includes('#toast.success') && home.includes('rgba(5, 150, 105')
  && home.includes('top: max(1.1rem') && admin.includes('.toast.error')
  && admin.includes('rgba(185, 28, 28') && admin.includes('top: max(1.1rem'),
  '成功提示应为绿色、失败和警告应为红色，并固定在相同位置');
ok(!admin.includes('vue-btn') && !admin.includes('h2>管理页面'), '不应沿用旧后台样式');
ok(!admin.includes('${'), '模板不应残留未替换占位符');
ok(admin.includes('/manifest') || admin.includes('/site.webmanifest'), '后台应引用 PWA 清单');

// 登录页
const login = renderLogin({ siteName: '简短分享', error: '账号或密码错误' });
ok(login.includes('账号或密码错误') && login.includes('管理员登录'), '登录页应显示错误与新品牌');
ok(login.includes('id="remember"') && login.includes('localStorage')
  && login.includes('username.value') && login.includes('password.value')
  && !login.includes('<label class="remember"'), '登录页应支持本地记住账号和密码，且只有开关可点击');
ok(login.includes('theme-toggle') && login.includes('su_theme'), '登录页应支持主题切换');
ok(login.includes('SameSite') === false, '登录页不应泄露 cookie 细节');
ok(login.includes('/apple-touch-icon.png'), '登录页应包含触屏图标');

// 访问密码独立认证页（不是覆盖式模态框）
const access = renderAccess({ siteName: '简短分享', error: '访问密码不正确', action: '/abc' });
ok(access.includes('access_password') && access.includes('<main class="card" aria-labelledby="access-title">')
  && !access.includes('role="dialog"') && !access.includes('aria-modal')
  && access.includes('aria-describedby="access-hint"') && access.includes('id="access-hint"')
  && access.includes('name="access_password" type="text"') && !access.includes('type="password"'),
  '访问密码应为独立认证页的 main 地标，不能声明为模态框，并固定明文');
ok(access.includes('访问密码不正确') && access.includes('action="/abc"'), '访问密码应显示错误并提交回当前路径');
ok(access.includes('theme-toggle') && access.includes('su_theme'), '访问密码页应支持主题切换');
ok([home, admin, login, access].every((html) => html.includes('@media (pointer: coarse)') && html.includes('font-size: 16px !important')), '触屏输入框应固定 16px，避免聚焦时自动缩放');

// 模板内脚本必须可解析（防止字符串里的 JS 语法错误）
for (const [name, html] of [['首页', home], ['后台', admin], ['登录页', login], ['访问验证页', access]]) {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  ok(scripts.length > 0, name + '应包含脚本');
  for (const script of scripts) {
    new Function(script);
  }
}

// page/iframe/OG 行为
const page = pageTemplate().replace(/\{长内容\}/g, '<b>hi</b>');
ok(page.includes('<b>hi</b>') && !page.includes('{长内容}'), 'page 应替换长内容');
ok(page.includes('class="content-lines"') && page.includes("row.className = 'line-row'")
  && page.includes('line-no') && page.includes('buildLines')
  && !page.includes('getClientRects'),
  'page 应使用一行一个 DOM 行显示行号，不再用 Range 测量');
ok(pageTemplate('测试站').includes('<title>测试站</title>'), 'page 标题应使用站点名称');
const iframe = iframeTemplate().replace(/\{套娃地址\}/g, escapeHtml('https://example.com/?a=1&b=2'));
ok(iframe.includes('src="https://example.com/?a=1&amp;b=2"'), 'iframe 应替换并转义地址');
ok(iframeTemplate('测试站').includes('<title>测试站</title>'), 'iframe 标题应使用站点名称');
const inserted = insertOgTags('<html><HEAD class="x"><title>t</title></HEAD></html>', '<meta property="og:title" content="x">');
ok(inserted.includes('<HEAD class="x"><meta property="og:title"'), 'OG 标签应插入 head');

// 内置矢量资源
ok(bgSvg().includes('<svg') && bgSvg().includes('feGaussianBlur'), '背景应为艺术渐变 SVG');
ok(faviconSvg().includes('<svg') && !faviconSvg().includes('🔗'), 'favicon 不应使用 emoji');
ok(ogSvg('<测试>').includes('&lt;测试&gt;'), 'OG 标题应转义');
ok(maskIconSvg().includes('<svg') && maskIconSvg().includes('<circle'), 'Safari 单色图标应正常');
const qr = qrSvg('https://s.example.com/中文?x=1');
ok(qr.startsWith('<svg') && qr.includes('fill="#fff"') && qr.includes('fill="#000"')
  && qr.includes('shape-rendering="crispEdges"') && qr.length > 1000, '二维码应使用白底黑码 SVG 图形');

// 生成的图标与分享图：真实二进制格式，不依赖用户上传
const ico = binaryAsset('favicon.ico');
ok(ico && ico.type === 'image/x-icon' && ico.bytes[0] === 0 && ico.bytes[2] === 1 && ico.bytes[3] === 0, 'favicon.ico 应是标准 ICO');
const ogJpg = binaryAsset('og.jpg');
ok(ogJpg && ogJpg.type === 'image/jpeg' && ogJpg.bytes[0] === 0xff && ogJpg.bytes[1] === 0xd8, 'OG 图应是 JPEG');
ok(binaryAsset('icon-512.png')?.bytes[0] === 0x89 && binaryAsset('icon-512.png')?.bytes[1] === 0x50, 'PWA 图标应是 PNG');
const manifest = buildManifest('测试站');
ok(manifest.name === '测试站' && manifest.icons.length === 3 && manifest.icons.some((item) => item.purpose === 'maskable'), 'PWA 清单应含图标与 maskable');

// 分享元数据：OG + Twitter + canonical
const social = socialMeta({
  title: '标题 <x>',
  description: '描述',
  url: 'https://s.example.com/a',
  siteName: '简短分享',
  origin: 'https://s.example.com',
  imageAlt: '分享卡片',
});
ok(social.includes('og:image:width') && social.includes('og:image:height') && social.includes('twitter:card'), '应包含完整 OG/Twitter 标签');
ok(social.includes('https://s.example.com/og.jpg') && social.includes('rel="canonical"'), '分享图应转成绝对地址并带 canonical');
ok(social.includes('标题 &lt;x&gt;'), '分享标题应转义');
ok(appHeadMeta({ siteName: '<坏>' }).includes('&lt;坏&gt;'), '站点名称应转义');

// D1 部署前自动关联
const d1Toml = [
  'name = "short-url-cf"',
  '[[d1_databases]]',
  'binding = "DB"',
  'database_name = "short-url"',
  'database_id = "REPLACE_WITH_YOUR_D1_DATABASE_ID"',
  '',
  '[vars]',
  'SITE_NAME = "简短分享"',
].join('\n');
const databaseId = '11111111-2222-3333-4444-555555555555';
const patched = patchDatabaseId(d1Toml, databaseId);
ok(parseD1Config(patched).databaseId === databaseId, '应把真实 database_id 写入 D1 配置块');
ok(parseD1Config(patched).databaseName === 'short-url' && patched.includes('[vars]'), '只改 D1 配置块，不影响其他段落');
ok(d1IdIsSet(databaseId) && !d1IdIsSet('REPLACE_WITH_YOUR_D1_DATABASE_ID'), '应能区分占位符与真实 ID');

console.log('自检通过：' + checks + ' 项断言');
