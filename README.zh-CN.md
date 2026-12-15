<p align="center">
  <img src="public/icons/icon-128.png" width="72" height="72" alt="Markdown Exporter for Gemini Notebook 图标" />
</p>

<h1 align="center">Markdown Exporter for Gemini Notebook</h1>

<p align="center">
  一个轻量、纯粹、不破坏原生体验的 Manifest V3 Chrome 扩展，专为 Gemini Notebook（原 NotebookLM，<code>notebook.google.com</code> / <code>notebooklm.google.com</code>）左侧「来源」栏设计。
</p>

<p align="center">
  <a href="README.md">English</a> | <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <a href="https://github.com/yencymake/gemini-notebook-exporter/actions/workflows/ci.yml"><img src="https://github.com/yencymake/gemini-notebook-exporter/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/manifest-v3-4f46e5" alt="Manifest V3" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT License" /></a>
</p>

---

<p align="center">
  <img src="assets/store/screenshot-1-sidebar-export.png" alt="Markdown Exporter for Gemini Notebook 侧边栏导出预览" width="840" />
</p>

## 功能特性

- **原生融合入口**：直接将极简下载按钮嵌入左侧「来源」栏的 `全选` 左侧空白处，复用原生多选 / 全选复选框，自动适配深色与浅色主题。
- **单选直下 / 多选打包**：
  - 仅勾选 1 项时，直接下载单篇 `.md` 文件。
  - 勾选 ≥ 2 项时，默认打包下载为 `<Notebook标题>_YYYYMMDD.zip`（可在扩展弹窗中关闭打包改为逐个下载）。
- **双引擎稳定提取**：
  - **后台接口（主引擎）**：通过同源只读请求与被动响应缓存极速拉取勾选内容，不闪烁、不打断当前浏览。
  - **页面模拟（兜底引擎）**：当遇到无法直接通过接口解析的条目时，自动回退到页面视图提取并转换为干净的 Markdown。
- **纯净 Markdown 输出**：还原标题层级、加粗/斜体/行内代码、无序/有序列表、GFM 表格与代码块。
- **极简扩展菜单**：仅保留「多选打包 ZIP」核心开关，点击即时生效。
- **多语言自动适配**：内置 Chrome `i18n`（覆盖英语、简体中文、繁體中文、日本語、한국어、Português (Brasil)、Tiếng Việt、Bahasa Indonesia、हिन्दी、Español、Français、Deutsch、Italiano、Türkçe、Русский、ไทย、العربية 等 17 种语言），并配有语言无关 DOM 定位兜底，自动跟随浏览器语言。

## 隐私承诺

- **100% 本地处理**：所有内容提取、Markdown 转换与 ZIP 打包均在你的浏览器本地完成。
- **零数据收集**：无埋点、无遥测、无广告，不向任何外部服务器发送笔记或个人信息，不使用远程加载代码。
- 详情请见 [PRIVACY.zh-CN.md](PRIVACY.zh-CN.md)（英文原版：[PRIVACY.md](PRIVACY.md)）。

## 安装与使用

### Chrome 应用商店
*（即将上线，过审后将在此补充商店链接。）*

### 从 Release 或源码加载
1. 前往 [GitHub Releases](https://github.com/yencymake/gemini-notebook-exporter/releases) 下载 `markdown-exporter-for-gemini-notebook-v*.zip` 并解压，**或**本地运行 `npm run build` 生成 `dist/` 目录。
2. 在 Chrome 地址栏输入 `chrome://extensions/`，开启右上角 **开发者模式**。
3. 点击 **加载已解压的扩展程序**，选择解压后的目录（或本项目的 `dist/` 目录）。
4. 打开任意 `https://notebook.google.com/`（或 `https://notebooklm.google.com/`）笔记本页面：
   - 勾选左侧「来源」中的任意条目或点击 `全选`。
   - 点击 `全选` 左侧新增的下载按钮即可导出。
   - 点击浏览器工具栏扩展图标，可随时开关「多选打包 ZIP」。

## 本地开发与打包

```bash
npm install
npm run typecheck
npm test
npm run build   # 构建未打包扩展到 dist/
npm run pack    # 构建并校验输出 Chrome 商店发布包 release/markdown-exporter-for-gemini-notebook-v<version>.zip
```

## 开源协议

[MIT](LICENSE) © 2026 yencymake

---

> **免责声明**：本项目为非官方开源工具，与 Google、Gemini 或 Gemini Notebook（原 NotebookLM）无任何关联、授权或赞助关系。
