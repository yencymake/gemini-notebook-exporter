# Gemini Notebook Exporter

一个轻量、纯粹、不破坏原生体验的 Manifest V3 Chrome 扩展，专为 **Gemini Notebook**（`notebook.google.com` / `notebooklm.google.com`）左侧「来源」栏设计。

## 功能特性

- **原生融合入口**：直接将极简下载按钮嵌入左侧「来源」栏的 `全选` 左侧空白处，复用原生多选 / 全选复选框，自动适配深色与浅色主题。
- **单选直下 / 多选打包**：
  - 仅勾选 1 项时，直接下载单篇 `.md` 文件。
  - 勾选 ≥ 2 项时，默认打包下载为 `<Notebook标题>_YYYYMMDD.zip`（可在扩展弹窗中关闭打包改为逐个下载）。
- **双引擎稳定提取**：
  - **后台接口（主引擎）**：通过同源只读请求与被动响应缓存极速拉取勾选内容，不闪烁、不打断当前浏览。
  - **页面模拟（兜底引擎）**：当遇到无法直接通过接口解析的条目时，自动回退到页面视图提取并转换为干净的 Markdown。
- **纯净 Markdown 输出**：还原标题层级、加粗/斜体/行内代码、无序/有序列表、GFM 表格与代码块。
- **极简扩展菜单**：仅保留「多选时打包为 ZIP」核心开关，点击即时生效。
- **多语言自动适配**：内置 Chrome `i18n`（覆盖英语、简体中文、繁體中文、日本語、한국어、Português (Brasil)、Tiếng Việt、Bahasa Indonesia、हिन्दी、Español、Français、Deutsch、Italiano、Türkçe、Русский、ไทย、العربية 等 17 种语言），并配有语言无关 DOM 定位兜底，自动跟随浏览器语言。

## 本地开发与构建

```bash
npm install
npm run typecheck
npm test
npm run build
```

构建完成后会在项目根目录生成 `dist/` 文件夹。

## 在 Chrome 中加载使用

1. 打开 Chrome 地址栏输入 `chrome://extensions/`，开启右上角 **开发者模式**。
2. 点击 **加载已解压的扩展程序**，选择本项目的 `dist/` 目录。
3. 打开任意 `https://notebook.google.com/` 或 `https://notebooklm.google.com/` 笔记本页面：
   - 勾选左侧「来源」中的任意条目或点击 `全选`。
   - 点击 `全选` 左侧新增的下载按钮即可导出。
   - 点击浏览器工具栏扩展图标，可随时开关「多选时打包为 ZIP」。
