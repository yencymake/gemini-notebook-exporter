# 隐私政策 — Markdown Exporter for Gemini Notebook

<p>
  <a href="PRIVACY.md">English</a> | <a href="PRIVACY.zh-CN.md">简体中文</a>
</p>

*最后更新：2026-12-15*

**Markdown Exporter for Gemini Notebook** 是一款开源 Chrome 扩展，用于将 `https://notebook.google.com/` 与 `https://notebooklm.google.com/` 页面中由用户主动勾选的来源导出为本地 Markdown（`.md`）或 `.zip` 文件。

## 1. 数据收集与传输

**本扩展不收集、不存储、不出售，也不向任何外部服务器传输用户数据。**

- **100% 本地处理**：所有来源内容提取、HTML/AST 到 Markdown 的转换以及 `.zip` 打包均严格在你的浏览器本地完成。
- **零统计与零追踪**：扩展不包含任何统计分析 SDK、遥测上报、崩溃收集、广告或第三方追踪脚本。
- **无远程代码**：所有 JavaScript 与静态资源均已随扩展包本地打包（`dist/`），不会加载或执行任何远程脚本。

## 2. 权限使用说明

- **`storage` 权限**：仅用于通过 `chrome.storage`（优先 `sync`，不可用时回退 `local`）保存本地偏好设置（`gne_export_settings`，如「多选打包 ZIP」开关状态）。扩展存储中绝不保存任何笔记本标题、来源标题或来源正文。
- **主机访问（`https://notebook.google.com/*`、`https://notebooklm.google.com/*`）**：
  - **内容脚本（`ISOLATED` 环境）**：在「来源」栏的「全选」复选框旁嵌入原生风格下载按钮，并在你点击导出时于本地完成 Markdown/ZIP 转换。
  - **页面桥接脚本（`MAIN` 环境）**：仅在内存中被动缓存同源页面响应，并在你主动触发导出时发起只读同源请求以无闪烁获取所选来源文本。所有请求与响应严格保留在你的浏览器与 Google Notebook 同源域之间。

## 3. 用户控制

你可以随时在 `chrome://extensions/` 中卸载本扩展或清除本地存储的偏好设置。只有在你主动点击下载按钮时才会执行导出。

## 4. 联系方式

如对本隐私政策有任何疑问，请通过 GitHub Issues 联系我们：
https://github.com/yencymake/gemini-notebook-exporter/issues
