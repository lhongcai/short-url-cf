# badge-maker（精简内置版）

- 上游：https://github.com/badges/shields/tree/master/badge-maker
- 版本：6.0.0
- 许可证：MIT OR Apache-2.0，见同目录 `LICENSE-MIT` 与 `LICENSE-APACHE`
- 入口：`index.js`，导出 `makeBadge` 与 `ValidationError`

## 精简内容

- 保留 badge-maker 的 SVG 渲染器、XML 构造和布局逻辑，直接作为 ESM 模块打包进 Worker。
- 不引入 shields.io 服务端逻辑、数据库或图标数据。
- 默认的 `anafanafo` 字宽依赖包含约 900KB 的 Verdana 字宽表；这里替换为 `text-width.js`，保留 11px Verdana 的 ASCII 精确宽度，并对中日韩文字和 emoji 按双宽估算，避免徽章溢出或留白过多。
- 默认的 `css-color-converter` 仅用于解析 CSS 颜色；这里改为 `color.js`，支持命名色和十六进制色，满足当前徽章配色。
- 当前只使用 `flat` 样式；其他样式代码仍保留在渲染器中，不会被服务端数据或外部资源触发。
