# Chrome Web Store 上架参考手册

本文档整理了提交 **Notebook Exporter for NotebookLM** 到 Chrome Web Store Developer Dashboard 所需的文案、权限合规说明与素材清单，可直接复制使用。

---

## 1. 商店展示信息（Store Listing）

### English (`en` - Default)

- **Name** (`extName`, ≤ 45 chars):
  `Notebook Exporter for NotebookLM`
- **Summary** (`extDescription`, ≤ 132 chars):
  `Export selected NotebookLM / Gemini Notebook sources from the left sidebar to Markdown or ZIP.`
- **Category**: `Productivity`
- **Language**: 勾选与 `_locales/` 匹配的 17 种语言
- **Detailed Description**:
  ```text
  Notebook Exporter for NotebookLM lets you cleanly export selected sources from the left "Sources" sidebar on notebooklm.google.com and notebook.google.com into standard Markdown (.md) or a bundled ZIP archive.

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

  Disclaimer: This is an unofficial open-source extension and is not affiliated with, endorsed by, or sponsored by Google or NotebookLM.
  ```

### 简体中文 (`zh_CN`)

- **名称**: `Notebook Exporter for NotebookLM`
- **简短说明**: `在 NotebookLM / Gemini Notebook 左侧来源栏快速导出已选来源为 Markdown 或打包为 ZIP。`
- **详细说明**:
  ```text
  Notebook Exporter for NotebookLM 是一款轻量、纯粹的扩展工具，帮助你在 notebooklm.google.com 与 notebook.google.com 的左侧「来源」栏一键导出已勾选的内容为标准 Markdown（.md）或打包为 ZIP 压缩包。

  核心特性：
  • 原生融合入口：在「全选」左侧嵌入极简下载按钮，自动适配深浅色主题。
  • 单选直下 / 多选打包：勾选 1 项直接下载 .md；勾选 ≥ 2 项默认打包为按日期命名的 .zip（可在扩展弹窗中随时关闭打包改为逐个下载）。
  • 双引擎稳定提取：优先通过只读同源请求静默拉取，不闪烁不打断浏览；遇到特殊条目自动回退到页面视图提取。
  • 纯净 Markdown 输出：完整保留标题层级、加粗/斜体/行内代码、列表、GFM 表格与代码块。
  • 17 种语言自动适配：自动跟随浏览器界面语言。

  隐私承诺：
  • 所有提取、转换与打包完全在浏览器本地完成。
  • 不收集任何笔记内容或个人信息，无埋点、无广告、无外部服务器通信。

  开源主页：https://github.com/yencymake/gemini-notebook-exporter

  免责声明：本扩展为非官方开源项目，与 Google、Gemini 或 NotebookLM 无任何关联或官方背书关系。
  ```

---

## 2. 隐私与审核表单（Privacy Practices）

- **Single Purpose Description**:
  ```text
  Export user-selected sources from the NotebookLM / Gemini Notebook sidebar to local Markdown (.md) or ZIP files.
  ```
- **`storage` Permission Justification**:
  ```text
  Used solely to persist the user's local export preference (such as whether multiple selected sources should be packaged into a ZIP file) via chrome.storage. No user content or notebook data is stored.
  ```
- **Host Permission / Content Script (`notebook.google.com`, `notebooklm.google.com`) & `world: "MAIN"` Justification**:
  ```text
  The extension runs exclusively on notebook.google.com and notebooklm.google.com. The ISOLATED content script renders the export button next to the "Select all" checkbox and converts selected items to Markdown/ZIP locally. The MAIN-world bridge passively caches same-origin notebook metadata in memory and performs read-only same-origin requests only when the user clicks the export button, strictly to fetch the selected source text without disrupting the UI. No requests or data are ever sent outside the Notebook origin.
  ```
- **Remote Code**:
  选择 **`No, I am not using Remote code`**（所有逻辑和依赖均由 Vite 本地打包在 `dist/` 中）。
- **Data Usage Certification**:
  勾选声明**不收集/不传输用户数据**（Extension does not collect or use user data）。
- **Privacy Policy URL**（将 GitHub 仓库设为 Public 后即可生效）:
  `https://github.com/yencymake/gemini-notebook-exporter/blob/main/PRIVACY.md`

---

## 3. 商店视觉素材与上传清单

> 注意：Chrome 商店要求所有截图与宣传图**不可包含 Alpha 透明通道**（请导出为无透明背景的 PNG 或 24-bit JPEG），且截图内不要露出私人笔记内容或个人谷歌账号头像。

1. **发布包**：运行 `npm run pack`，上传生成的 `release/notebook-exporter-for-notebooklm-v1.0.0.zip`（ZIP 根目录直接包含 `manifest.json`）。
2. **商店图标**：`128×128` PNG（已就绪：[public/icons/icon-128.png](../public/icons/icon-128.png)）。
3. **功能截图**（必填至少 1 张，推荐 3 张，尺寸 **`1280×800`**）：
   - 截图 1：深/浅色 NotebookLM 左侧「来源」栏勾选状态 + 嵌入的下载按钮。
   - 截图 2：浏览器工具栏弹窗「多选打包 ZIP」开关 + 导出结果提示。
   - 截图 3：导出的 Markdown 文件对比展示（标题、表格、代码块保留效果）。
4. **小型宣传图（Small Promo Tile）**（推荐，`440×280`，无透明通道）。
