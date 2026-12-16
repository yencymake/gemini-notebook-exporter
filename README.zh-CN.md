<p align="center">
  <img src="public/icons/icon-128.png" width="72" height="72" alt="Markdown Exporter for Gemini Notebook 图标" />
</p>

<h1 align="center">Markdown Exporter for Gemini Notebook</h1>

<p align="center">
  轻量极简的 Chrome 扩展，将 Gemini Notebook（原 NotebookLM）左侧「来源」栏中勾选的内容快速导出为纯净 Markdown 或 ZIP。
</p>

<p align="center">
  <a href="README.md">English</a> | <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/markdown-exporter-for-gem/dkopiibjbokafdpniegjnjnhillcmaom"><img src="https://img.shields.io/badge/Chrome%20Web%20Store-Install-4285F4?logo=googlechrome&logoColor=white" alt="Chrome Web Store" /></a>
  <a href="https://github.com/yencymake/gemini-notebook-exporter/actions/workflows/ci.yml"><img src="https://github.com/yencymake/gemini-notebook-exporter/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/manifest-v3-4f46e5" alt="Manifest V3" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT License" /></a>
</p>

---

<p align="center">
  <img src="assets/store/screenshot-1-sidebar-export.png" alt="Markdown Exporter for Gemini Notebook 侧边栏导出预览" width="840" />
</p>

## 功能特性

- **原生融合入口**：直接将极简下载按钮嵌入左侧「来源」栏的「全选」左侧，自动适配浅色与深色主题。
- **单选直下，多选打包**：勾选 1 项直接下载单篇 `.md`；勾选多项默认打包为按日期命名的 `<Notebook标题>_YYYYMMDD.zip`（可在扩展弹窗中切换为逐个下载）。
- **静默快速导出**：在后台直接提取所选来源，不切换页面、不闪烁、不打断当前阅读。
- **纯净 Markdown 输出**：保留标题层级、加粗/斜体、行内代码、列表、GFM 表格与代码块。

## 隐私承诺

- **100% 本地处理**：所有内容提取、Markdown 转换与 ZIP 打包均在浏览器本地完成。
- **零数据收集**：无埋点、无追踪、无任何外部数据上传，详情见 [PRIVACY.zh-CN.md](PRIVACY.zh-CN.md)（英文版：[PRIVACY.md](PRIVACY.md)）。

## 安装与使用

### Chrome 应用商店
直接前往 [Chrome 应用商店](https://chromewebstore.google.com/detail/markdown-exporter-for-gem/dkopiibjbokafdpniegjnjnhillcmaom) 一键安装。

### 从 Release 手动安装
1. 前往 [GitHub Releases](https://github.com/yencymake/gemini-notebook-exporter/releases) 下载 `markdown-exporter-for-gemini-notebook-v*.zip` 并解压。
2. 打开 Chrome 地址栏输入 `chrome://extensions/`，开启右上角 **开发者模式**，点击 **加载已解压的扩展程序** 并选择解压目录。
3. 打开 `https://notebook.google.com/`（或 `https://notebooklm.google.com/`）任意笔记本，在左侧勾选需要导出的来源后点击「全选」旁的下载按钮即可。

### 从源码构建

```bash
npm install
npm run build   # 生成 dist/ 目录
```

## 开源协议

[MIT](LICENSE) © 2026 yencymake

---

> **免责声明**：本项目为非官方开源工具，与 Google、Gemini 或 Gemini Notebook（原 NotebookLM）无任何关联、授权或赞助关系。
