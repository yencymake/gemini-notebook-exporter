<p align="center">
  <img src="public/icons/icon-128.png" width="72" height="72" alt="Markdown Exporter for Gemini Notebook icon" />
</p>

<h1 align="center">Markdown Exporter for Gemini Notebook</h1>

<p align="center">
  Lightweight Manifest V3 Chrome extension to export selected Gemini Notebook (formerly NotebookLM) sources as clean Markdown or ZIP.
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
  <img src="assets/store/screenshot-1-sidebar-export.png" alt="Markdown Exporter for Gemini Notebook sidebar preview" width="840" />
</p>

## Features

- **Native Sidebar Integration**: Places a minimal download button directly beside the **Select all** control in the left Sources panel, adapting automatically to light and dark themes.
- **Single `.md` or Batch `.zip`**:
  - Select **1** source to download a single `.md` file immediately.
  - Select **2 or more** sources to download `<NotebookTitle>_YYYYMMDD.zip` (can be switched to individual file downloads in the extension popup).
- **Dual Extraction Engine**:
  - **Primary (Same-Origin Read-Only RPC & Passive Cache)**: Fetches selected source content cleanly in the background without flickering or interrupting your active view.
  - **Fallback (DOM View Extraction)**: Automatically falls back to page-view extraction when an item cannot be parsed directly via RPC.
- **Clean Markdown Output**: Preserves heading hierarchy, bold/italic/inline code, ordered/unordered lists, GFM tables, and fenced code blocks.
- **Minimal Popup**: Single-row toggle for **ZIP multiple files**, applied immediately.
- **17 Languages Built In**: Full Chrome `i18n` localization (`ar`, `de`, `en`, `es`, `fr`, `hi`, `id`, `it`, `ja`, `ko`, `pt_BR`, `ru`, `th`, `tr`, `vi`, `zh_CN`, `zh_TW`) paired with language-agnostic DOM anchor fallback.

## Privacy

- **100% Local Processing**: All extraction, Markdown conversion, and ZIP packaging happen inside your browser.
- **Zero Data Collection**: No analytics, no tracking, no external servers, and no remote code.
- See [PRIVACY.md](PRIVACY.md) for full details.

## Installation

### Chrome Web Store
*(Coming soon — store link will be added once published.)*

### Load Unpacked from Release or Source
1. Download the latest `markdown-exporter-for-gemini-notebook-v*.zip` from [GitHub Releases](https://github.com/yencymake/gemini-notebook-exporter/releases) and extract it, **or** build from source (`npm run build` outputs `dist/`).
2. Open `chrome://extensions/` in Chrome and enable **Developer mode**.
3. Click **Load unpacked** and select the extracted folder (or `dist/`).
4. Open any notebook on `https://notebook.google.com/` (or `https://notebooklm.google.com/`):
   - Check one or more sources (or **Select all**) in the left Sources sidebar.
   - Click the export button next to **Select all** to download.
   - Click the extension toolbar icon anytime to toggle **ZIP multiple files**.

## Development

```bash
npm install
npm run typecheck
npm test
npm run build   # builds unpacked extension into dist/
npm run pack    # builds dist/ and creates release/markdown-exporter-for-gemini-notebook-v<version>.zip
```

## License

[MIT](LICENSE) © 2026 yencymake

---

> **Disclaimer**: Unofficial open-source tool. Not affiliated with, endorsed by, or sponsored by Google, Gemini, or Gemini Notebook (formerly NotebookLM).
