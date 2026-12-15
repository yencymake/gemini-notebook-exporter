# Privacy Policy — Markdown Exporter for Gemini Notebook

<p>
  <a href="PRIVACY.md">English</a> | <a href="PRIVACY.zh-CN.md">简体中文</a>
</p>

*Last updated: 2026-12-15*

**Markdown Exporter for Gemini Notebook** is an open-source Chrome extension designed to export user-selected sources from `https://notebook.google.com/` and `https://notebooklm.google.com/` into local Markdown (`.md`) or `.zip` files.

## 1. Data Collection & Transmission

**We do not collect, store, sell, or transmit any user data to external servers.**

- **100% Local Processing**: All source extraction, HTML/AST-to-Markdown conversion, and `.zip` packaging happen strictly inside your browser.
- **No Analytics or Tracking**: The extension contains no analytics SDKs, telemetry, crash reporting, advertisements, or third-party tracking scripts.
- **No Remote Code**: All JavaScript and assets are bundled locally inside the extension package (`dist/`). No remote scripts are loaded or executed.

## 2. How Permissions Are Used

- **`storage` permission**: Used exclusively to save your local extension preference (`gne_export_settings`, such as whether multiple exported files are packaged into a `.zip`) via `chrome.storage` (`sync`, falling back to `local`). No notebook titles, source titles, or source contents are ever stored in extension storage.
- **Host access (`https://notebook.google.com/*`, `https://notebooklm.google.com/*`)**:
  - **Content script (`ISOLATED` world)**: Injects the native-style export button next to the "Select all" checkbox in the Sources sidebar and converts selected content to Markdown/ZIP when you click export.
  - **Page bridge (`MAIN` world)**: Passively observes same-origin Gemini Notebook responses in memory and performs read-only same-origin requests only when you trigger an export, strictly to retrieve the text of the sources you selected without flickering the UI. Requests and responses stay strictly between your browser and Google's Notebook domain.

## 3. User Control

You can uninstall the extension or clear its stored preferences at any time via `chrome://extensions/`. Exports run only when you explicitly click the download button.

## 4. Contact

If you have any questions about this privacy policy, please open an issue at:
https://github.com/yencymake/gemini-notebook-exporter/issues
