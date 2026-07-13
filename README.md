# JueClip 掘金剪藏

一个 [Tampermonkey](https://www.tampermonkey.net/) 脚本：在掘金（juejin.cn）文章页面一键把正文转成 Markdown，复制到剪贴板或另存为 `.md` 文件，方便归档进个人知识库。

## 特性

- **还原度高**：直接从页面内嵌数据中取原始正文，而不是解析渲染后的 DOM，标题、加粗、链接、图片、表格、有序/无序列表都能正确转换
- **保留 mermaid 图表源码**：掘金渲染后的图表 DOM 里没有源码，本脚本会把 `language-mermaid` 代码块的原始文本还原到 Markdown 代码块里，图表可以在其他 Markdown 工具里重新渲染
- **代码块保留语言标注**：`​```js`、`​```python` 等语言标签会原样保留
- **两种保存方式**：文章右下角悬浮按钮，主按钮复制到剪贴板，展开菜单可另存为文件（文件名取自文章标题）
- **零依赖**：单文件脚本，不请求任何第三方服务，`@grant none`

## 安装

1. 先安装浏览器扩展 [Tampermonkey](https://www.tampermonkey.net/)
2. 点击安装本脚本：[jueclip.js](https://raw.githubusercontent.com/xing133/JueClip/main/jueclip.js)（Tampermonkey 会自动识别并弹出安装确认页）
3. 打开任意一篇掘金文章（`https://juejin.cn/post/*`），右下角会出现悬浮按钮

## 使用

- 点击「复制 Markdown」→ 正文 Markdown 进入剪贴板，直接粘贴到 Obsidian / Notion / 编辑器
- 点击按钮右侧的 ▾ → 「保存为文件」→ 以文章标题为文件名下载 `.md` 文件

## 已知限制

- 仅在掘金文章详情页（`/post/*`）生效
- 依赖掘金页面内嵌的 `web_html_content` / `app_html_content` 数据字段，若掘金改版调整了页面结构，抓取逻辑可能需要同步更新
- 仅做个人知识库存档用途，请遵守掘金的内容版权与使用条款，不用于批量抓取或商业用途

## License

[MIT](./LICENSE)
