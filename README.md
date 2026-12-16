<p align="center">
  <img src="public/icons/icon-128.png" width="72" height="72" alt="Markdown Exporter for Gemini Notebook icon" />
</p>

<h1 align="center">Markdown Exporter for Gemini Notebook</h1>

<p align="center">
  A lightweight Chrome extension to export selected sources from Gemini Notebook (formerly NotebookLM) as clean Markdown or ZIP.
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
  <img src="assets/store/screenshot-1-sidebar-export.png" alt="Markdown Exporter for Gemini Notebook sidebar preview" width="840" />
</p>

## Features

- **Native Sidebar Button**: Embeds a minimal download button right beside **Select all** in the left Sources panel, matching both light and dark themes.
- **Single `.md` or Batch `.zip`**: Check 1 source to download a single `.md` file, or 2+ sources to download `<NotebookTitle>_YYYYMMDD.zip` (with a popup toggle for individual downloads).
- **Fast, Silent Export**: Extracts selected sources in the background without switching views or interrupting your reading.
- **Clean Markdown**: Preserves headings, bold/italic, inline code, lists, GFM tables, and fenced code blocks.

## Privacy

- **100% Local Processing**: All extraction, Markdown conversion, and ZIP packaging happen inside your browser.
- **Zero Data Collection**: No analytics, no tracking, and no data ever leaves your browser. See [PRIVACY.md](PRIVACY.md).

## Installation

### Chrome Web Store
Install directly from the [Chrome Web Store](https://chromewebstore.google.com/detail/markdown-exporter-for-gem/dkopiibjbokafdpniegjnjnhillcmaom).

### Load Unpacked from Release
1. Download `markdown-exporter-for-gemini-notebook-v*.zip` from [GitHub Releases](https://github.com/yencymake/gemini-notebook-exporter/releases) and extract it.
2. Open `chrome://extensions/` in Chrome, enable **Developer mode**, click **Load unpacked**, and select the extracted folder.
3. Open a notebook on `https://notebook.google.com/` (or `https://notebooklm.google.com/`), select sources in the left sidebar, and click the download button next to **Select all**.

### Build from Source

```bash
npm install
npm run build   # outputs dist/
```

## License

[MIT](LICENSE) © 2026 yencymake

---

> **Disclaimer**: Unofficial open-source tool. Not affiliated with, endorsed by, or sponsored by Google, Gemini, or Gemini Notebook (formerly NotebookLM).
