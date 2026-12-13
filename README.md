<div align="center">

<h1>short-url-cf</h1>

<p>把长链接、文本和网页变成一个好记的短链接。<br>运行在 Cloudflare Workers + D1 上，不需要服务器，也不需要自己维护数据库。</p>

<p>
  <a href="https://github.com/lmq8267/short-url-go">
    <img src="https://img.shields.io/badge/Go-Original-00ADD8?logo=go&logoColor=white" alt="Go 原版项目">
  </a>
  <a href="https://workers.cloudflare.com/">
    <img src="https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white" alt="Cloudflare Workers">
  </a>
  <img src="https://img.shields.io/badge/Database-D1-0B7285" alt="Cloudflare D1">
  <img src="https://img.shields.io/badge/JavaScript-ESM-F7DF1E?logo=javascript&logoColor=black" alt="JavaScript ESM">
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-AGPL--3.0-blue" alt="许可证">
  </a>
</p>

<p>
  <a href="https://deploy.workers.cloudflare.com/?url=https://github.com/lmq8267/short-url-cf">
    <img src="https://deploy.workers.cloudflare.com/button" alt="一键部署到 Cloudflare">
  </a>
</p>

</div>

---

## 这是什么

这是一个可以直接部署到 Cloudflare 的短链接服务。

你可以把一条很长的网址、一段纯文本、一个 HTML 页面，或者一个需要嵌入的网页，生成一个短地址发给别人。除了缩短链接，它还带访问密码、有效期、阅后即焚、访问统计和管理后台，适合个人使用，也适合小团队内部共享资料。

原来的版本是 Go 写的：[lmq8267/short-url-go](https://github.com/lmq8267/short-url-go)。当前这个项目是 Cloudflare Worker 版，保留了原版的功能，同时把存储和登录都放到了 Cloudflare。

## 你可以用它做什么

- 把长网址变成短链接，支持自定义后缀
- 分享纯文本、格式化文本、HTML 页面和 iframe 网页
- 给链接设置后缀密码，修改链接时需要验证
- 给访问者设置访问密码，打开短链时先验证
- 设置有效期，到期自动失效
- 开启阅后即焚，第一次访问后删除
- 在后台查看访问次数、今日新增和今日访问
- 搜索、筛选、排序、批量删除短链
- 导出和恢复短链、统计数据和站点设置
- 生成二维码、网站图标和社交分享图
- 查询 IP 归属地、浏览器信息和 MAC 厂商
- 在首页保存最近 40 条生成记录，点击即可回填
- 自动跟随系统深浅色，支持桌面和手机
- 所有页面不依赖外部 CDN，访问更稳定

## 界面预览

| 首页 | 控制台 |
|:---:|:---:|
| ![首页](image/首页.png) | ![控制台](image/控制台.png) |

| 站点设置 | 备份与恢复 |
|:---:|:---:|
| ![站点设置](image/站点设置.png) | ![备份与恢复](image/备份与恢复.png) |

## 部署

有两种方式。第一次部署建议先把管理员账号和密码准备好。

### 方式一：无需 Fork

点击下面的按钮，按照 Cloudflare 的提示授权并部署即可：

[![一键部署到 CloudFlare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/lmq8267/short-url-cf)

部署时需要注意：

1. Cloudflare 会从仓库创建 Worker 项目，不需要你手动 Fork。
2. 在部署页面或 Worker 的 **Settings → Variables and Secrets** 中设置 `ADMIN_USERNAME` 和 `ADMIN_PASSWORD`。
3. D1 数据库不需要手动创建。部署脚本会读取 `wrangler.toml` 里的 `database_name`，自动查找或创建同名 D1，并把真实的 `database_id` 写入构建工作区。
4. 如果 Cloudflare Workers Builds 没有自动完成 D1 关联，可以把 **Build command** 设为 `npm run build`，**Deploy command** 保持 `npx wrangler deploy`；也可以直接把 Deploy command 设为 `npm run deploy`。
5. 部署完成后，在 Worker 的 **Settings → Domains & Routes → Add custom domain** 绑定自己的域名。不需要再配置 A 记录，也不需要额外做转发规则。

### 方式二：Fork 后部署

1. 打开 [short-url-cf](https://github.com/lmq8267/short-url-cf)，点击右上角 **Fork**，把仓库复制到自己的 GitHub 账号。
2. 在 Cloudflare 控制台进入 **Workers & Pages**，选择 **Create → Connect to Git**，连接你 Fork 后的仓库。
3. 构建和部署命令填：
   - Build command：`npm run build`
   - Deploy command：`npx wrangler deploy`
   - 或者 Deploy command 直接填：`npm run deploy`
4. 在 Worker 的环境变量中设置管理员账号和密码。`ADMIN_PASSWORD` 推荐使用加密变量，不要直接写进公开仓库。
5. 等待部署完成，然后绑定自定义域名。

如果你习惯在本地部署，也可以这样操作：

```bash
git clone https://github.com/lmq8267/short-url-cf.git
cd short-url-cf
npm install
npx wrangler login
npx wrangler secret put ADMIN_PASSWORD
npm run deploy
```

本地开发可以使用：

```bash
cat > .dev.vars <<'EOF'
ADMIN_ENABLED=true
ADMIN_USERNAME=admin
ADMIN_PASSWORD=local-test-password
PBKDF2_ITERATIONS=10000
EOF
npm run dev
```

`wrangler dev` 会使用本地 D1，不会连接线上数据库。表结构和管理员账号会在第一次请求时自动创建。

### 部署完成后，请马上做这件事

绑定域名后，打开：

```text
https://你的域名/admin
```

使用默认账号登录：

```text
用户名：admin
密码：admin
```

如果你在部署时设置过 `ADMIN_USERNAME` 或 `ADMIN_PASSWORD`，请使用自己设置的值。

**登录成功后立刻去「站点设置 → 账号安全」修改密码。** 默认密码只适合让项目第一次跑起来，任何知道默认密码的人都能进入后台。

管理员账号也可以这样设置：

- 在 `wrangler.toml` 的 `[vars]` 中修改 `ADMIN_USERNAME` / `ADMIN_PASSWORD`
- 或者在 Cloudflare Worker 的 **Settings → Variables and Secrets** 中修改
- 密码更推荐使用 `npx wrangler secret put ADMIN_PASSWORD`

注意：这些变量主要用于**第一次创建管理员账号**。账号已经存在后，再改环境变量不会自动修改数据库里的密码，请直接在后台「账号安全」中修改。

如果使用 `wrangler.toml`，可以这样写：

```toml
[vars]
ADMIN_USERNAME = "your-name"
ADMIN_PASSWORD = "change-this-password"
```

不要把真实密码提交到公开仓库。更安全的做法是保留 `ADMIN_USERNAME` 在 `[vars]` 中，把密码放到加密变量：

```bash
npx wrangler secret put ADMIN_PASSWORD
```

## 配置项

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `SITE_NAME` | `简短分享` | 站点名称，后台也可以修改 |
| `EMAIL` | 空 | 联系站长信息，支持邮箱、电话、微信等文本；留空时首页不展示 |
| `IMG` | 空 | 背景图地址；留空使用内置艺术渐变背景 |
| `ADMIN_ENABLED` | `true` | 是否启用管理后台，必须显式设为 `true` 或 `1` |
| `ADMIN_USERNAME` | `admin` | 首次创建的管理员用户名 |
| `ADMIN_PASSWORD` | `admin` | 首次创建的管理员密码，建议用 secret 覆盖 |
| `SESSION_TTL_HOURS` | `12` | 登录会话有效期，单位小时 |
| `SESSION_BIND_IP` | `true` | 会话是否绑定客户端 IP；移动网络频繁切换时可以设为 `false` |
| `PBKDF2_ITERATIONS` | `100000` | 密码哈希迭代次数，范围 10000–600000 |

> 免费计划如果登录时出现 Worker CPU 超限（1102 错误），可以把 `PBKDF2_ITERATIONS` 调到 `10000`，或者升级到付费计划。

## 怎么使用

打开首页，选择功能后填写内容即可：

| 功能 | 适合什么 |
| --- | --- |
| 短链接 | 跳转到另一个网址 |
| 纯文本 | 分享一段文字，访问时原样显示 |
| HTML 网页 | 分享一段 HTML，页面会直接渲染 |
| 排版文本 | 用统一模板展示长文本，自动处理排版 |
| 嵌套网页 | 把目标网页放进 iframe 中展示 |

访问不同功能的短链时，行为也不一样：

| 类型 | 访问短链时会发生什么 |
| --- | --- |
| `link` | 302 跳转到目标地址，子路径和查询参数会一起带上 |
| `text` | 直接以纯文本显示内容 |
| `html` | 原样渲染 HTML，并自动补充分享标题、描述和图片 |
| `page` | 套用站点排版模板展示内容，内容不会被当成 HTML 执行 |
| `iframe` | 在当前页面中嵌入目标网页；用 curl 或 wget 访问时直接跳转 |

后缀可以留空，系统会随机生成 8 位；也可以自己填写。后缀密码至少 4 位，访问密码至少 4 位，都可以留空。生成成功后会显示短链接和二维码。

首页右上角还有历史记录，会保存当前浏览器最近 40 条成功生成的记录。

## 访问路径

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| `POST` | `/api` | 创建或更新短链 |
| `GET` | `/:后缀` | 访问短链 |
| `GET` | `/?id=ip` | 返回当前访客 IP 和归属地 |
| `GET` | `/?id=svg` | 返回当前访客 IP 和归属地的 SVG 徽章 |
| `GET` | `/?id=ua` | 返回当前浏览器、系统和设备的 SVG 徽章 |
| `GET` | `/?ip=IP地址` | 查询指定 IP 的归属地，文本或 SVG |
| `GET` | `/?mac=MAC地址` | 查询 MAC 厂商名 |
| `GET` | `/healthz` | 健康检查 |
| `GET` | `/admin` | 管理后台 |
| `GET` | `/admin-auth` | 后台登录页 |

所有响应都允许任意来源跨域访问。

## 创建短链 API

请求地址：

```text
POST https://你的域名/api
```

请求头：

```text
Content-Type: application/json
```

### 请求参数

| 参数 | 必填 | 说明 |
| --- | --- | --- |
| `longUrl` | 是 | 长链接、文本内容或 HTML；不能为空，最多 100000 个字符 |
| `shortCode` | 否 | 自定义后缀；最多 120 位，不能包含 `/`，留空随机生成 8 位 |
| `type` | 是 | `link`、`text`、`html`、`page` 或 `iframe` |
| `expiration` | 否 | 有效期分钟数，留空永久；支持负数，主要用于测试立即过期 |
| `burn_after_reading` | 否 | 设为 `true` 时，第一次访问后删除 |
| `password` | 否 | 后缀密码，至少 4 位；修改已有后缀时必须提供正确密码 |
| `accessPassword` | 否 | 访问密码，至少 4 位；留空表示不设置；也兼容 `access_password` |

补充说明：

- `link` 和 `iframe` 会自动补全 `http://` 或 `https://`。
- `text`、`html`、`page` 的内容会保留原始换行、空格、缩进和特殊字符。
- `page` 会把内容作为文本排版，不会把内容当成 HTML 执行。
- 已存在的后缀需要使用正确的后缀密码才能覆盖或修改。
- 更新时显式传入空的 `accessPassword` 可以清除访问密码；不传则保留原来的访问密码。
- 后缀 `api`、`admin`、`admin-auth` 和系统保留路径不能使用。

### 成功响应

```json
{
  "type": "link",
  "short_url": "https://你的域名/demo",
  "URL_NAME": "demo"
}
```

### 错误响应示例

```json
{
  "error": "错误！内容不能为空。"
}
```

常见状态码：

| 状态码 | 含义 |
| --- | --- |
| `200` | 创建或更新成功 |
| `400` | 参数或内容不合法 |
| `405` | 请求方法不是 POST |
| `409` | 后缀被其他请求同时修改，需要重试 |
| `500` | 服务器内部错误 |

## curl 示例

创建一个普通短链接：

```bash
curl -LksS 'https://你的域名/api' \
  -H 'Content-Type: application/json' \
  -d '{
    "longUrl": "https://example.com/very/long/url",
    "shortCode": "demo",
    "type": "link"
  }'
```

在 JavaScript 中调用：

```js
const response = await fetch('https://你的域名/api', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    longUrl: 'https://example.com/docs',
    shortCode: 'docs',
    type: 'link',
  }),
});

const result = await response.json();
console.log(result.short_url);
```

创建带后缀密码、访问密码和有效期的短链：

```bash
curl -LksS 'https://你的域名/api' \
  -H 'Content-Type: application/json' \
  -d '{
    "longUrl": "https://example.com/private",
    "shortCode": "private-demo",
    "type": "link",
    "password": "edit-password",
    "accessPassword": "visit-password",
    "expiration": 1440,
    "burn_after_reading": false
  }'
```

更新已有短链：

```bash
curl -LksS 'https://你的域名/api' \
  -H 'Content-Type: application/json' \
  -d '{
    "longUrl": "https://example.com/new-content",
    "shortCode": "private-demo",
    "type": "text",
    "password": "edit-password",
    "accessPassword": "new-visit-password"
  }'
```

访问短链：

```bash
curl -i 'https://你的域名/demo'
```

查询 MAC 厂商：

```bash
curl -LksS 'https://你的域名/?mac=A8:C6:47'
```

完整的小脚本：

```bash
#!/usr/bin/env bash
set -euo pipefail

API='https://你的域名/api'

create_short_url() {
  curl -LksS "$API" \
    -H 'Content-Type: application/json' \
    -d "$1"
}

create_short_url '{
  "longUrl": "https://example.com/docs",
  "shortCode": "docs",
  "type": "link"
}'
```

## MAC 厂商查询

请求：

```text
GET /?mac=MAC地址
```

支持这些写法：

```text
/?mac=A8:C6:47
/?mac=A8-C6-47
/?mac=A8|C6|47
/?mac=A8.C6.47
/?mac=A8 C6 47
/?mac=A8C647
```

参数说明：

- 支持 `:`、`-`、`|`、`.`、空格等分隔符，也支持完全不带分隔符。
- 支持 6 位 OUI 前缀，也支持完整 12 位 MAC 地址。
- 查询时取前 6 位匹配厂商。
- 大小写不敏感。
- 没有匹配时返回：`未查询到厂商信息`。

示例：

```bash
curl -LksS 'https://你的域名/?mac=A8:C6:47'
```

返回厂商名。

## IP 和 UA 徽章

### 文本查询

```bash
curl -LksS 'https://你的域名/?ip=203.0.113.10'
curl -LksS 'https://你的域名/?id=ip'
```

### SVG 徽章

```text
/?id=svg
/?id=ua
/?ip=203.0.113.10&id=svg
```

HTML 页面中可以直接这样嵌入：

```html
<p>
  <img src="https://你的域名/?id=ua" alt="浏览器信息" height="20">
</p>

<p>
  <img src="https://你的域名/?ip=203.0.113.10&amp;id=svg" alt="IP 归属地" height="20">
</p>
```

Markdown 中也可以直接使用：

```markdown
![浏览器信息](https://你的域名/?id=ua)
![IP 归属地](https://你的域名/?ip=203.0.113.10&id=svg)
```

`?id=svg` 和 `?ip=...&id=svg` 在没有查到归属地时不会生成错误徽章，避免页面上出现损坏图片。IP 归属地依赖第三方查询服务，查不到时会返回“未查询到归属地信息”，不会影响短链功能。

## 项目结构

| 路径 | 作用 |
| --- | --- |
| `wrangler.toml` | Worker、D1 和默认环境变量配置 |
| `schema.sql` | D1 表结构 |
| `package.json` | 部署、开发、测试和图标生成命令 |
| `LICENSE` | AGPL-3.0-or-later 许可证全文 |
| `image/` | README 使用的界面截图 |
| `scripts/check.mjs` | 语法、模板、图标和配置自检 |
| `scripts/integration.mjs` | 端到端流程测试 |
| `scripts/prepare-d1.mjs` | 部署前自动创建或关联 D1 |
| `scripts/generate-icons.py` | 可选，重新生成图标和分享图 |
| `src/index.js` | 路由、短链业务、公开 API 和后台 API |
| `src/db.js` | D1 查询、统计、备份恢复 |
| `src/auth.js` | 密码哈希、登录会话和权限校验 |
| `src/utils.js` | 北京时间、IP、UA、SVG 徽章和跨域响应 |
| `src/assets.js` | 背景、图标、PWA 清单和分享图 |
| `src/mac.js` | MAC/OUI 查询和在线翻译 |
| `src/ouiVendors.js` | 从 OUI 数据提取的厂商名映射 |
| `src/qr.js` | 二维码 SVG 生成 |
| `src/generated-assets.js` | 自动生成的图标和分享图数据 |
| `src/templates/home.js` | 首页 |
| `src/templates/admin.js` | 管理后台 |
| `src/templates/login.js` | 登录页 |
| `src/templates/access.js` | 访问密码验证页 |
| `src/templates/pages.js` | `page` 和 `iframe` 模板 |
| `src/templates/theme.js` | 跨页面主题切换 |
| `src/vendor/ua-parser-js.js` | 内置的 UA 解析库 |
| `src/vendor/badge-maker/` | 内置的 SVG 徽章渲染代码 |

## 测试

```bash
node scripts/check.mjs        # 自检，112 项断言
node scripts/integration.mjs  # 端到端测试，152 项断言，需要本机 python3
```

集成测试会用本机 `python3` 的 `sqlite3` 模拟 D1，直接调用 Worker 的 `fetch`，不需要安装 Wrangler。

## 第三方组件

| 组件 | 版本 | 用途 | 许可证 |
| --- | --- | --- | --- |
| `ua-parser-js` | 2.0.11 | 识别浏览器、系统和设备 | AGPL-3.0-or-later |
| `badge-maker` | 6.0.0 | 生成 SVG 徽章 | MIT OR Apache-2.0 |
| `wrangler` | 4.x | 本地开发和部署工具，不参与 Worker 运行时 | 以上游为准 |
| Python Pillow / Noto CJK | 可选 | 重新生成图标和分享图时使用，普通部署不需要 | 以各自项目为准 |

## 许可证

本项目按 **AGPL-3.0-or-later** 发布，完整许可证见 [LICENSE](LICENSE)。

你可以按照许可证使用、修改和分发本项目；如果只是部署自己的实例，也请保留本项目和第三方的版权、许可证说明。二次分发时请一并保留 `LICENSE` 和 `src/vendor/` 下的第三方许可证文件。

## 免责声明

- 本项目只提供链接和内容分享能力，请勿用于违法、侵权、钓鱼、恶意跳转或其他不当用途。
- 短链内容由使用者自行发布和负责，项目作者不对第三方内容承担责任。
- 访问密码和后缀密码用于访问控制，不等同于加密存储，请不要用它保存高度敏感信息。
- IP 归属地、UA 识别和 MAC 厂商翻译依赖第三方服务，可能出现延迟、失败或不准确，不影响短链的核心功能。
- 部署后请立即修改默认管理员密码，并为 Cloudflare 账号开启二次验证。
- 本项目按现状提供，不承诺适销性、特定用途适用性或不间断运行；使用和部署风险由使用者自行承担。
