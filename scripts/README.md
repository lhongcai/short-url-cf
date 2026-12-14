# short-url · Cloudflare Worker + D1 版

把原 Go 单文件服务完整迁移到 Cloudflare Worker：短链、文本、HTML、网页文本、iframe 五种分享方式，后缀密码、访问密码、有效期、阅后即焚、访问统计、后台增删改查全部保留。管理后台重新设计为液态玻璃控制台，登录认证改为 D1 账号 + PBKDF2 加盐哈希 + 服务端会话。

- 运行环境：Cloudflare Workers（免费/付费均可）+ D1
- 前端依赖：零外部 CDN，首页背景由 Worker 动态生成 SVG，国内外访问都不依赖第三方图床
- 管理后台：桌面/移动端自适应，自动跟随系统深浅色，无 emoji 图标
- 认证：PBKDF2-SHA256、随机令牌、D1 存储、可撤销、可全端退出、登录限流、操作审计
- 时区：所有时间统一为北京时间（UTC+8）

---

## 1. 功能对照

| 原 Go 版 | Worker + D1 版 |
| --- | --- |
| 本地 JSON 文件 / Redis | D1（`rules` / `stats` / `settings` / `audit_logs`） |
| 环境变量账号密码直接比对 | `admin_users` 表 + PBKDF2-SHA256 加盐哈希 |
| 固定 Cookie + 全局失败计数 | 随机会话令牌（D1 存哈希）+ 按 IP/用户名双维度限流 |
| 日志文件 `/admin` 查看 | D1 操作审计日志，后台可分页查看、清空 |
| 离线 IP 库（qqwry 等） | 保留公开 IP 归属地查询；代码、测试和文档中的 IP/地区示例统一使用保留地址与占位符 |
| 后台朴素表格样式 | 全新液态玻璃控制台（统计卡片、搜索筛选、排序分页、跨页多选、编辑弹窗、移动端表格横向滚动） |
| 首页远程背景图 + 占位邮箱 | 内置艺术渐变背景 + 可配置联系站长联系方式（邮箱、电话、微信等均可，为空时不展示） |
| 需要自己准备 favicon / 分享图 | 自动生成 ICO、SVG、PNG、PWA 清单和 1200×630 OG 图 |

未保留：Redis 同步、本地文件存储、守护进程、命令行参数、离线 IP 数据库。这些在 Cloudflare 平台上由 D1、Workers、Cloudflare 地理信息替代。

## 2. 部署

### 2.1 准备

需要 Node.js 18+ 和 Cloudflare 账号。Wrangler 未随仓库安装，需要执行一次：

```bash
npm install
npx wrangler login
```

> 本仓库不会自动安装依赖；`npm install` 仅安装 `wrangler` 开发工具。

### 2.2 D1 自动创建与关联

不需要手动执行 `wrangler d1 create`，也不需要自己填 `database_id`。部署前运行：

```bash
npm run deploy
```

脚本 `scripts/prepare-d1.mjs` 会读取 `wrangler.toml` 里的 `database_name`，按顺序处理：

1. 当前账号里已有同名 D1：直接复用。
2. 没有同名 D1：自动创建一个。
3. 把真实的 `database_id` 写入当前工作区的 `wrangler.toml`，随后执行 `wrangler deploy`。
4. 表结构由 Worker 首次请求自动 `CREATE TABLE IF NOT EXISTS`，也不用手动跑 SQL。

在 Cloudflare Workers Builds 里，依赖安装阶段会通过 `postinstall` 先尝试自动关联一次（没有凭据时只提示、不中断安装）。如果日志里提示未完成，再二选一补上：

- **Build command** 填 `npm run build`，Deploy command 保持 `npx wrangler deploy`；
- 或者 **Deploy command** 直接填 `npm run deploy`。

两种方式都会在部署进程启动前完成 D1 创建与关联。Cloudflare 会自动注入账号凭据；本地首次运行需要先 `npx wrangler login`。

> 仓库里的 `database_id` 始终保留占位符是正常的。自动关联只修改构建工作区里的文件；每次构建都会重新查找或创建同名 D1，不会重复建库。

如果希望固定使用某个已有的 D1，也可以手动把真实 `database_id` 填进去，脚本检测到有效 ID 会直接跳过。

### 2.3 配置管理员密码

首次初始化账号会读取 `ADMIN_USERNAME` / `ADMIN_PASSWORD`。密码只用于创建账号，之后数据库里只有哈希。

推荐把密码放进加密变量，而不是写进 `wrangler.toml`：

```bash
npx wrangler secret put ADMIN_PASSWORD
# 输入一个至少 8 位的强密码
```

在 Cloudflare Workers Builds 中，也可以在 Worker 的 Settings → Variables and Secrets 里添加 `ADMIN_PASSWORD`。

`wrangler.toml` 中的默认值是 `admin/admin`，仅用于让项目开箱可跑。**第一次登录后请立刻在后台「站点设置 → 账号安全」修改密码**，否则任何知道默认密码的人都能进入后台。

已有账号后，再改环境变量不会自动改数据库密码，请在后台修改。

### 2.4 部署

```bash
npm run deploy
```

部署完成后：

- 首页：`https://<worker>.<subdomain>.workers.dev/`
- 管理后台：`https://<worker>.<subdomain>.workers.dev/admin`
- 登录页：`/admin-auth`

绑定自定义域名：Cloudflare 控制台 → Workers & Pages → 选择 Worker → Settings → Domains & Routes → Add custom domain。无需再配 A 记录或转发规则。

### 2.5 本地开发

```bash
cp .dev.vars.example .dev.vars
npm run dev
```

`wrangler dev` 使用本地 D1，不会再访问远程数据库；D1 自动关联脚本在开发模式下会自动跳过。表结构和管理员账号仍由 Worker 首次请求自动创建。

`.dev.vars` 示例：

```dotenv
ADMIN_PASSWORD=local-test-password
PBKDF2_ITERATIONS=10000
```

## 3. 配置项

`wrangler.toml` 的 `[vars]`：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `SITE_NAME` | `简短分享` | 站点名称，后台也可在线修改 |
| `EMAIL` | 空 | 联系站长联系方式，后台也可在线修改；支持邮箱、电话、微信等任意文本，最多 120 个字符；为空时首页不展示联系信息 |
| `IMG` | 空 | 背景图地址；留空使用内置艺术渐变 `/bg.svg` |
| `ADMIN_ENABLED` | `true` | 是否启用 `/admin`；必须显式设为 `true`/`1` 才启用 |
| `ADMIN_USERNAME` | `admin` | 首次创建的管理员用户名（之后以数据库为准） |
| `ADMIN_PASSWORD` | `admin` | 首次创建的管理员密码（建议用 secret 覆盖） |
| `SESSION_TTL_HOURS` | `12` | 会话有效期，默认 12 小时 |
| `SESSION_BIND_IP` | `true` | 会话是否绑定客户端 IP；移动网络频繁切换可设为 `false` |
| `PBKDF2_ITERATIONS` | `100000` | 密码哈希迭代次数，10000–600000 |

> **免费计划提示**：PBKDF2 是故意设计得慢的。若登录时出现 Worker CPU 超限（1102 错误），可把 `PBKDF2_ITERATIONS` 降到 `10000`，或升级到付费计划使用默认的 `100000`。

后台「站点设置」会覆盖 `SITE_NAME` / `EMAIL` / `IMG`（存 D1，优先级更高），环境变量作为初始默认值。

## 4. 登录与安全

- 密码：PBKDF2-SHA256 + 16 字节随机盐，迭代次数随记录保存，支持以后调高。
- 会话：32 字节随机令牌，Cookie 仅保存令牌；D1 只保存 `SHA-256(令牌)`，数据库泄露也无法直接登录。
- Cookie：`HttpOnly`、`SameSite=Strict`、生产环境 `Secure`、有效期由 `SESSION_TTL_HOURS` 控制（默认 12 小时，到期后需重新登录）。
- 登录页「记住密码」按需求保存在浏览器 `localStorage`，不是服务端 7 天会话；明文存储意味着同源 XSS 或公共电脑会带来泄露风险，只应在个人设备使用。
- 会话撤销：改密码会撤销其他设备；「退出所有设备」撤销全部会话；退出登录立即删除当前会话。
- 限流：同一 IP 或同一用户名连续失败 5 次，锁定 15 分钟；失败与成功都写审计日志。
- CSRF：变更接口要求 `X-Requested-With: fetch`，并校验 `Origin` 同源；结合 `SameSite=Strict`。
- 响应头：后台与登录页带 CSP、`X-Frame-Options: DENY`、`Referrer-Policy: no-referrer`。
- 跨域：所有响应统一返回 `Access-Control-Allow-Origin: *`、`Access-Control-Allow-Methods: *`、`Access-Control-Allow-Headers: *`，OPTIONS 预检同样适用。
- SSRF：POST/PUT 透明转发时禁止代理到自身、localhost 和常见内网网段。
- SQL 注入：规则、日志、设置、会话等查询全部使用 D1 `prepare().bind()` 参数绑定；排序字段使用白名单，`LIKE` 搜索转义 `%`、`_` 和反斜杠。Worker 运行时不调用 shell，前端只通过 JSON API 交互。

> **同源提醒**：`html` 和 `page` 类型仍允许发布可执行页面，但已增加 CSP `sandbox`（不包含 `allow-same-origin`），页面脚本可以运行，却不能读取本站 Cookie 或 localStorage。仍建议不要用已登录后台的浏览器打开来源不明的短链；生产环境可以把分享域名与后台域名分开部署。

### 再加一层 Cloudflare Access（推荐）

内置登录已经可用；如果需要企业级 SSO、邮箱验证码或硬件密钥，可以在 Cloudflare Zero Trust 里再加一层，Worker 代码无需修改：

1. Zero Trust → Access → Applications → Add an application → Self-hosted。
2. 域名填 `你的域名/admin*`（如需保护登录页，把 `/admin-auth*` 也加上）。
3. 配置 Allow 策略（邮箱、GitHub、Google、OTP 等）。
4. 保存后，访问 `/admin` 会先经过 Access 验证，再进入本项目自己的账号登录。

这样即使内置密码泄露，仍然需要先通过 Access 身份验证。

## 5. 使用方式

### 5.1 首页

打开首页即可创建：选择功能、后缀（留空随机 8 位，自定义最多 120 位，不限制最短长度）、后缀密码（4–120 位）、访问密码（4–200 位）、有效期、阅后即焚、内容（最多 100000 字符）。后缀密码和访问密码输入框固定明文显示。输入框在输入和失焦时实时提示长度错误。生成后可复制或打开短链，结果区会显示二维码，右键图片可保存。访问密码留空表示无需密码；设置后打开短链会先显示独立的访问密码认证页，验证成功后才渲染内容。首页不查询统计（避免每次打开都消耗 D1 额度），仅在配置了联系站长联系方式时于底部展示联系方式；页脚可按后台设置加载 IP 归属地和浏览器信息徽章。

首页、登录页、管理后台右上角都有主题按钮，默认跟随系统，点击后保存到浏览器本地，所有页面共用同一个主题值。首页右上角还提供历史记录按钮，会在当前浏览器保存最近 40 条成功生成的记录，按日期分组并以卡片展示；点击卡片可回填功能、后缀、密码、访问密码、有效期、阅后即焚和内容。同一后缀不会覆盖旧记录，只有所有表单值都相同的历史记录才会去重；记录包含填写的密码，请勿在公共设备使用。

### 5.2 API

与原版保持一致：

```bash
curl -s 'https://你的域名/api' -X POST -H 'Content-Type: application/json' -d '{
  "longUrl": "https://example.com/very/long/url",
  "shortCode": "demo",
  "type": "link",
  "expiration": "",
  "burn_after_reading": false,
  "password": "",
  "accessPassword": ""
}'
```

返回：

```json
{"type":"link","short_url":"https://你的域名/demo","URL_NAME":"demo"}
```

字段说明：

- `longUrl`：长链接、文本内容或 HTML 源码；不能为空或只含空白，最多 100000 字符，API 与后台编辑都会校验；内容按原始格式保存，换行、空格、缩进和特殊符号不会被压缩成一行
- `shortCode`：后缀；最多 120 位，不限制最短长度；留空随机生成 8 位；不能包含 `/`；`api`、`admin`、`admin-auth` 等保留词不可用
- `type`：`link` 缩短链接 / `text` 纯文本 / `html` HTML 网页 / `page` 排版文本 / `iframe` 嵌套网页；`page` 与 `iframe` 页面标题使用后台站点名称
- `expiration`：有效期分钟数，留空永久；支持负数（立即过期，主要用于测试）
- `burn_after_reading`：`true` 阅后即焚
- `password`：后缀密码；至少 4 位；已存在的后缀必须提供正确密码才能覆盖或修改访问密码
- `accessPassword`：访问密码（也兼容 `access_password`）；至少 4 位；留空表示无需密码。设置后访问短链需要先验证，成功验证会记住 7 天；也可用 `?password=访问密码` 或 `?pwd=访问密码` 直接跳过验证页

> 兼容说明：历史数据中已存在的短后缀、短后缀密码和短访问密码仍可继续使用；只有新建或修改为新值时才按上面的最小长度校验。

更新示例：

```bash
curl -s 'https://你的域名/api' -X POST -H 'Content-Type: application/json' -d '{
  "longUrl": "新的内容",
  "shortCode": "demo",
  "type": "text",
  "password": "原来的密码",
  "accessPassword": "新的访问密码"
}'
```

### 5.3 短链行为

- `link`：302 跳转；子路径会拼接到目标地址，查询参数会保留；支持 WebSocket（转成 `ws://` / `wss://` 跳转）；非 GET 请求会透明转发（含 POST 表单）。
- `text`：`text/plain` 原样输出。
- `html`：原样输出 HTML，并自动插入完整的 OG/Twitter 分享标签。
- `page`：套用可调字号/配色的文本模板。
- `iframe`：整页嵌入；curl/wget 等命令行客户端直接 302 到目标。
- 过期：访问时自动删除并返回“链接已过期”。
- 阅后即焚：第一次访问后立即删除。
- 访问密码：未验证时在当前后缀路径上显示独立的访问密码认证页，密码输入框固定明文显示；连续输错 5 次会触发与后台登录相同的 15 分钟冷却；验证成功后写 Cookie 并重新渲染原后缀内容。查询参数和 Cookie 只用于本站验证，不会转发给目标地址。

### 5.4 辅助接口

| 路径 | 说明 |
| --- | --- |
| `/?id=ip` | 当前访客 IP + 归属地，优先百度企服，失败或为空回退 ipdatacloud → ip258 |
| `/?id=svg` | 当前访客 IP + 归属地 SVG 徽章，查询失败不生成错误 SVG |
| `/?id=ua` | 当前浏览器/系统 SVG 徽章，使用内置 ua-parser-js 识别设备、设备类型、系统、浏览器、引擎与 CPU |
| `/?ip=<示例IP>` | 公开查询任意 IP 归属地，无需登录；依次回退百度企服 → ipdatacloud → ip258，全部失败返回“未查询到归属地信息”；带 `id=svg` 或 `Accept: image/svg+xml` 时返回 SVG，失败不生成 SVG |
| `/?mac=<OUI或完整MAC>` | 查询 MAC 厂商名，支持 `:`、`-`、`|`、`.`、空格等分隔符，也支持无分隔符；6–12 位十六进制均可，前缀取前 6 位查询 OUI；未匹配返回“未查询到厂商信息” |
| `/favicon.ico` | 标准 ICO（内嵌 16/32/48 三种尺寸） |
| `/favicon.svg` | 矢量站点图标 |
| `/favicon-16x16.png`、`/favicon-32x32.png` | PNG 图标 |
| `/icon-192.png`、`/icon-512.png` | PWA 与 Android 图标 |
| `/apple-touch-icon.png` | iOS 触屏图标 |
| `/mask-icon.svg` | Safari 固定标签页单色图标 |
| `/site.webmanifest` | PWA 清单（名称跟随后台设置） |
| `/browserconfig.xml`、`/mstile-150.png` | Windows 磁贴 |
| `/og.jpg` | 1200×630 分享图（Open Graph / Twitter Card） |
| `/og.svg` | 动态文字版分享图，可带 `?t=标题` |
| `/qr.svg?text=<URL>` | 生成短链二维码 SVG，支持 UTF-8 与 URL 编码，可直接右键保存 |
| `/bg.svg` | 内置艺术渐变背景 |
| `/healthz` | 健康检查 |

`/?mac=` 查询只翻译厂商名，不翻译地址和国家字段；依次尝试 Google → lolimi → findmyip → suyanw 四个在线翻译源，每个源最多等待 4 秒，翻译失败时返回英文原名。翻译结果在当前 Worker isolate 内缓存，减少重复请求。

### 5.5 图标与分享图

所有图标、PWA 清单和 OG 分享图都由代码生成并随 Worker 一起打包，**不需要用户准备或上传任何图片**：

- 浏览器标签页：ICO + SVG + 16/32 PNG
- iOS / Android：180、192、512 PNG，支持添加到主屏幕
- Windows：`browserconfig.xml` + 150 磁贴
- 社交分享：1200×630 JPEG，并带齐 `og:*`、`twitter:*`、canonical、description 等标准标签
- 首页额外带 schema.org `WebSite` 结构化数据

分享页的标题、描述、URL 会按实际短链动态生成；`/site.webmanifest` 的站点名称跟随后台「站点设置」。

只有想改图标设计时才需要重新生成（依赖 Python Pillow 和 Noto CJK 字体，普通部署不需要）：

```bash
npm run icons
```

生成结果写入 `src/generated-assets.js`，已随仓库提交。

> `og.jpg` 里的站名是生成时的默认名称；如果在后台改了站点名并希望分享图同步，执行 `ICON_SITE_NAME="你的站名" npm run icons` 重新生成后提交即可。不重新生成也不影响功能，分享标题和描述仍会实时使用新站名。

## 6. 管理后台

`/admin` 提供：

- 四个统计卡片：后缀总数、今日新增、总转址、今日转址；打开页面或手动刷新时更新，不再定时轮询，减少 D1 每日额度消耗。只统计成功访问，过期/不存在/API/密码验证失败等不计入
- 服务端搜索（后缀 / 内容 / IP / 后缀密码 / 访问密码）、类型筛选、表头点击排序（再次点击切换升降序）、分页（5–1000 条/页）
- 跨页多选、批量删除、一键清理过期
- 编辑弹窗：内容（最多 100000 字符）、类型、后缀密码（4–120 位）、访问密码（4–200 位）、到期时间、阅后即焚；输入时实时校验长度，旧数据中的短密码仍可保留
- 复制短链、后缀密码与访问密码默认明文展示；编辑短链和账号安全中的密码输入框也固定明文显示；长链接内容超出时自动省略，点击打开完整内容弹窗，保留换行、空格、缩进并可一键复制
- 修改密码：当前密码、新密码、确认新密码逐行排列，4–200 位，两次不一致时在输入过程中立即提示
- 客户端 IP 在表格中显示具体地址，点击 IP 打开弹窗，显示加载动画，由服务端复用百度企服 → ipdatacloud → ip258 的逻辑按需查询，只返回归属地；操作日志中的 IP 也使用同一个弹窗。该内部接口沿用后台登录态。创建和公开 API 更新记录请求方 IP，控制台编辑不改写该字段。
- 操作日志：登录、编辑、删除、清理、设置变更等；日志保留客户端 IP 供排查；超长详情使用跑马灯展示
- 备份与恢复：完整导出短链、统计和站点设置为 `站点名称_年-月-日_数量.json`，特殊字符由 JSON 标准转义原样保存，导入后与备份字段一致；导入时统计逐项保留较大值，站点设置与当前不同会列为差异由用户选择导入备份还是保留现有；支持拖入或选择同格式备份导入；导入前校验后缀、文件大小和格式，重名后缀会在弹窗内列出备份版本与现有版本，由用户逐条选择，全部处理完后冲突容器自动隐藏；冲突表格禁止换行、超长值跑马灯滚动，并支持鼠标拖拽滚动和横向滚动。管理员账号、会话和登录限流属于安全/运行时数据，不放入常规备份
- 站点设置：站点名称、联系站长联系方式、背景图
- 账号安全：修改密码（三个输入框逐行排列并显示结果提示）、退出所有设备
- 登录页支持「记住密码」：勾选后把账号密码保存在当前浏览器的 localStorage，下次打开登录页自动填充；登录失败会清除保存内容。不要在公共设备勾选，localStorage 不是密码保险箱
- 主题切换：默认跟随系统，点击后记住选择，所有页面共用
- 表格固定表头、主题化斑马行和悬停过渡；除长链接外，超长字段使用跑马灯滚动，悬停暂停；长链接列单行省略、不自动换行，点击任意长链接内容会打开完整内容弹窗，弹窗保留原始换行、空格和缩进，并支持一键复制
- 页面滚动超过 320px 后右下角动态显示「回到顶部」按钮，支持平滑滚动和安全区避让
- 首页生成结果附带二维码，内容为短链地址；二维码在 Worker 内直接编码为 SVG，不经过第三方服务
- 首页右上角提供使用帮助，按使用顺序介绍功能、选项和 API 字段；内置 curl、wget、JavaScript、PHP 示例标签页，接口地址自动使用当前页面域名，代码块可一键复制
- 备份恢复的特殊字符（引号、反斜杠、换行、HTML、emoji 等）只经过 JSON 编解码，不做 HTML 转义，导出后再导入字段保持一致
- 所有弹窗标题固定在滚动区域顶部，内容单独滚动；按钮使用主题背景色和光晕

移动端保持表格布局，不再拆成卡片；表格支持横向滚动查看全部列，固定表头、斑马行和悬停效果在桌面与移动端一致；弹窗滚动区域与圆角分离，滚动条不会破坏圆角；输入框 16px 防止 iOS 自动缩放；顶部操作栏和工具栏自动换行，避免按钮偏移或溢出。

## 7. 数据维护

```bash
# 导出（备份）
npx wrangler d1 export short-url --remote --output=short-url-backup.sql

# 查看规则数量
npx wrangler d1 execute short-url --remote --command="SELECT COUNT(*) FROM rules"

# 查看管理员账号（只有哈希）
npx wrangler d1 execute short-url --remote --command="SELECT username, iterations, updated_at FROM admin_users"

# 清空会话（强制所有设备重新登录）
npx wrangler d1 execute short-url --remote --command="DELETE FROM admin_sessions"

# 旧库升级访问密码列（Worker 首次请求会自动检测并补列，也可手动执行）
npx wrangler d1 execute short-url --remote --command="ALTER TABLE rules ADD COLUMN access_password TEXT NOT NULL DEFAULT ''"
```

审计日志约保留最近 500 条，后台可手动清空。

## 8. 测试

```bash
node scripts/check.mjs        # 语法、模板、密码哈希、图标与 D1 配置（112 项断言）
node scripts/integration.mjs  # 端到端流程（152 项断言，需本机 python3）
```

`integration.mjs` 用本机 `python3` 的 `sqlite3` 模拟 D1，直接调用 Worker 的 `fetch`，覆盖创建/更新/删除短链、五种类型、访问密码验证与冷却、过期、阅后即焚、登录、IP 绑定、CSRF、密码修改、会话撤销、设置、日志、ICO/PNG/OG 图与 PWA 清单。不需要安装 wrangler。

## 9. 目录结构

```
cf-worker/
├── wrangler.toml
├── schema.sql
├── package.json
├── scripts/
│   ├── check.mjs            自检
│   ├── integration.mjs      端到端测试
│   ├── prepare-d1.mjs       部署前自动创建/关联 D1
│   └── generate-icons.py    重新生成图标与 OG 图（可选）
└── src/
    ├── index.js             路由与业务
    ├── db.js                D1 访问层
    ├── auth.js              密码哈希与会话
    ├── utils.js             北京时间、转义、UA 解析、徽章
    ├── assets.js            背景、图标、PWA 清单
    ├── mac.js               MAC/OUI 厂商查询与在线翻译
    ├── ouiVendors.js        从 OUI 数据提取的厂商名映射
    ├── generated-assets.js  自动生成的 ICO/PNG/JPEG base64（已提交）
    ├── vendor/
    │   ├── ua-parser-js.js  ua-parser-js 2.0.11 ESM 构建（AGPL-3.0-or-later，已内置）
    │   ├── ua-parser-js.LICENSE
    │   └── badge-maker/     badge-maker 6.0.0 SVG 核心（MIT OR Apache-2.0，精简字宽/颜色依赖）
    └── templates/
        ├── home.js          首页
        ├── admin.js         管理控制台
        ├── login.js         登录页
        ├── access.js        访问密码认证页
        ├── theme.js         跨页面主题脚本
        ├── meta.js          OG/Twitter/图标等页面头部
        └── pages.js         page / iframe 模板
```

## 10. 备注

- 如果部署在 Cloudflare 代理的域名下，客户端 IP 取 `CF-Connecting-IP`，不会被伪造的 `X-Forwarded-For` 影响。
- `/?id=ip` 和 `/?id=svg` 展示当前访客 IP 及第三方归属地；后台表格、编辑弹窗和日志也保留具体 IP，归属地由弹窗按需查询。IPv6 客户端会原样记录，无 Cloudflare 头时使用转发链首项。
- 公开 IP 归属地查询依赖第三方 `qifu.baidu.com`、`app.ipdatacloud.com`、`ip258.cn`；访问 `/?id=ip`、`/?id=svg`、`/?ip=...` 或后台弹窗时才按顺序出站调用，单接口 5 秒、总 12 秒超时，全部失败会显示“未查询到归属地信息”，不影响短链核心功能。
- 代码、测试和文档中的 IP/地区仅使用保留地址或占位符，不包含真实用户数据。
- 并发写入使用 D1 的单写者串行化 + 条件 SQL，不需要进程锁；`rules.version` 用于规则创建/编辑/阅后即焚的乐观锁，旧库首次请求会自动补列。
- UA 识别使用内置的 `ua-parser-js` 2.0.11（AGPL-3.0-or-later），文件随 Worker 打包，不依赖本机 npm 安装或运行时 CDN。
- SVG 徽章使用内置的 `badge-maker` 6.0.0（MIT OR Apache-2.0）SVG 核心；为避免约 900KB 的字宽表，使用轻量 11px Verdana ASCII 宽度 + CJK/emoji 双宽估算。
