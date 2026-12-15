# Chrome Web Store Submission Guide

<p>
  <a href="chrome-web-store.md">English</a> | <a href="chrome-web-store.zh-CN.md">简体中文</a>
</p>

This guide provides ready-to-paste English copy, compliance justifications, visual asset references, and upload steps for submitting **Markdown Exporter for Gemini Notebook** to the Chrome Web Store Developer Dashboard.

---

## 1. Store Listing (English — Primary)

- **Name** (`extName`, ≤ 45 chars):
  `Markdown Exporter for Gemini Notebook`
- **Summary** (`extDescription`, ≤ 132 chars):
  `Export selected Gemini Notebook (NotebookLM) sources from the left sidebar to Markdown or ZIP.`
- **Category**: `Workflow & Planning` (or `Tools`)
- **Language**: Select all 17 supported locales matching `public/_locales/`.
- **Detailed Description**:

```text
Markdown Exporter for Gemini Notebook lets you cleanly export selected sources from the left "Sources" sidebar on Gemini Notebook (formerly NotebookLM — notebook.google.com and notebooklm.google.com) into standard Markdown (.md) or a bundled ZIP archive.

Key Features:
• Native Sidebar Button: Integrates a minimal download button right next to "Select all", matching both light and dark themes.
• Single or Batch Export: Check 1 source to download a single .md file, or check 2+ sources to download a dated .zip archive (toggleable to individual downloads in the popup).
• Dual Extraction Engine: Uses fast, read-only same-origin retrieval with automatic page-view fallback when needed—no flashing tabs or interrupted reading.
• Clean Markdown Output: Preserves headings, bold/italic/inline code, nested lists, GFM tables, and fenced code blocks.
• 17 Languages Supported: Follows your browser language automatically.

Privacy First:
• 100% local processing inside your browser.
• Zero analytics, zero tracking, zero ads, and no data sent to any third-party server.

Source code & issues: https://github.com/yencymake/gemini-notebook-exporter

Disclaimer: This is an unofficial open-source extension and is not affiliated with, endorsed by, or sponsored by Google, Gemini, or Gemini Notebook (formerly NotebookLM).
```

- **Additional Store Fields**:
  - **Official URL**: *(Leave blank unless you own a Search Console–verified domain)*
  - **Homepage URL**: `https://github.com/yencymake/gemini-notebook-exporter`
  - **Support URL**: `https://github.com/yencymake/gemini-notebook-exporter/issues`
  - **Mature content**: Unchecked

*(For optional Simplified Chinese store listing copy, see [chrome-web-store.zh-CN.md](chrome-web-store.zh-CN.md).)*

---

## 2. Privacy Practices & Review Form

- **Single Purpose Description**:

```text
Export user-selected sources from the Gemini Notebook (formerly NotebookLM) sidebar to local Markdown (.md) or ZIP files.
```

- **`storage` Permission Justification**:

```text
Used solely to persist the user's local export preference (such as whether multiple selected sources should be packaged into a ZIP file) via chrome.storage. No user content or notebook data is stored.
```

- **Host Access (`notebook.google.com`, `notebooklm.google.com`) & `world: "MAIN"` Justification**:

```text
The extension runs exclusively on notebook.google.com and notebooklm.google.com. The ISOLATED content script renders the export button next to the "Select all" checkbox and converts selected items to Markdown/ZIP locally. The MAIN-world bridge passively caches same-origin notebook metadata in memory and performs read-only same-origin requests only when the user clicks the export button, strictly to fetch the selected source text without disrupting the UI. No requests or data are ever sent outside the Notebook origin.
```

- **Remote Code**: Select **`No, I am not using Remote code`** (all code and dependencies are bundled locally by Vite inside `dist/`).
- **Data Usage**:
  - Leave all 9 top data-type checkboxes **unchecked** (everything is processed locally in the browser and never transmitted).
  - Check all 3 compliance certification statements at the bottom.
- **Privacy Policy URL**:
  `https://github.com/yencymake/gemini-notebook-exporter/blob/main/PRIVACY.md`

---

## 3. Visual Assets & Upload Checklist

All store images are pre-generated in **24-bit RGB PNG (no alpha channel)** under `assets/store/` (and can be regenerated anytime via `npm run assets:store`):

| Slot | Dimensions | File | Notes |
| --- | --- | --- | --- |
| Store Icon | `128×128` | [`public/icons/icon-128.png`](../public/icons/icon-128.png) | Bundled inside the release ZIP |
| Screenshot 1 | `1280×800` | [`assets/store/screenshot-1-sidebar-export.png`](../assets/store/screenshot-1-sidebar-export.png) | Light 3-pane workspace & sidebar button |
| Screenshot 2 | `1280×800` | [`assets/store/screenshot-2-markdown-zip.png`](../assets/store/screenshot-2-markdown-zip.png) | Markdown output & ZIP archive |
| Screenshot 3 | `1280×800` | [`assets/store/screenshot-3-dark-popup.png`](../assets/store/screenshot-3-dark-popup.png) | Dark mode, popup & privacy highlights |
| Small Promo Tile | `440×280` | [`assets/store/promo-small-440x280.png`](../assets/store/promo-small-440x280.png) | Upload to Small promo tile slot only |
| Marquee Promo Tile | `1400×560` | [`assets/store/promo-marquee-1400x560.png`](../assets/store/promo-marquee-1400x560.png) | Upload to Marquee promo tile slot only |

### Upload Steps
1. Run `npm run pack` to build and verify `release/markdown-exporter-for-gemini-notebook-v1.0.0.zip` (`manifest.json` sits at the ZIP root).
2. Upload the ZIP in **Chrome Web Store Developer Dashboard → Package**.
3. Fill out **Store listing** and **Privacy practices** using Sections 1–2 above, upload each asset into its matching slot from Section 3, and submit for review.
