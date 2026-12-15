# Chrome Web Store 上架参考手册（简体中文备选）

<p>
  <a href="chrome-web-store.md">English</a> | <a href="chrome-web-store.zh-CN.md">简体中文</a>
</p>

本文档为 [chrome-web-store.md](chrome-web-store.md) 的简体中文备选版本，包含可在商店后台补充的简体中文展示文案及中文审核说明对照。

---

## 1. 商店展示信息（简体中文备选）

- **名称** (`extName`, ≤ 45 字符)：
  `Markdown Exporter for Gemini Notebook`
- **简短说明** (`extDescription`, ≤ 132 字符)：
  `在 Gemini Notebook（原 NotebookLM）左侧来源栏快速导出已选来源为 Markdown 或打包为 ZIP。`
- **类别**：`工作流与规划（Workflow & Planning）`（或 `工具（Tools）`）
- **详细说明**：

```text
Markdown Exporter for Gemini Notebook 是一款轻量、纯粹的扩展工具，帮助你在 Gemini Notebook（原 NotebookLM，notebook.google.com 与 notebooklm.google.com）的左侧「来源」栏一键导出已勾选的内容为标准 Markdown（.md）或打包为 ZIP 压缩包。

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

免责声明：本扩展为非官方开源项目，与 Google、Gemini 或 Gemini Notebook（原 NotebookLM）无任何关联或官方背书关系。
```

- **其它字段**：
  - 官方网站网址：留空
  - 首页网址：`https://github.com/yencymake/gemini-notebook-exporter`
  - 支持网址：`https://github.com/yencymake/gemini-notebook-exporter/issues`

---

## 2. 审核表单说明（中文对照）

> 提交审核表单时请优先填写 [chrome-web-store.md](chrome-web-store.md) 中的英文版理由。

- **单一用途**：仅用于将 Gemini Notebook（原 NotebookLM）左侧「来源」栏中用户主动勾选的条目导出为本地 Markdown（`.md`）或 `.zip` 文件。
- **`storage` 权限**：仅通过 `chrome.storage` 保存用户的本地导出偏好设置（例如多选时是否打包为 ZIP），不存储任何笔记本或来源内容。
- **主机访问与 `world: "MAIN"`**：仅在 `notebook.google.com` 与 `notebooklm.google.com` 运行。`ISOLATED` 脚本负责渲染按钮与本地转换；`MAIN` 桥接脚本仅在用户点击导出时执行同源只读请求与内存缓存，无任何外部通信。
- **远程代码**：选择不使用远程代码（所有脚本已由 Vite 本地打包在 `dist/` 中）。
- **数据使用**：上方 9 项数据类型全不勾选，下方 3 条合规承诺全勾选。
- **隐私政策链接**：`https://github.com/yencymake/gemini-notebook-exporter/blob/main/PRIVACY.md`。

---

## 3. 已备好的视觉素材与上传步骤

所有商店图片已预先生成在 `assets/store/`（均为无 Alpha 透明通道的 `RGB` PNG，可随时运行 `npm run assets:store` 重新生成）：

- **商店图标**（`128×128`）：[`public/icons/icon-128.png`](../public/icons/icon-128.png)（已自动打入发布 ZIP）
- **截图**（仅上传这 3 张 `1280×800` 到「截图」栏）：
  - [`assets/store/screenshot-1-sidebar-export.png`](../assets/store/screenshot-1-sidebar-export.png)
  - [`assets/store/screenshot-2-markdown-zip.png`](../assets/store/screenshot-2-markdown-zip.png)
  - [`assets/store/screenshot-3-dark-popup.png`](../assets/store/screenshot-3-dark-popup.png)
- **小型宣传图块**（`440×280`）：[`assets/store/promo-small-440x280.png`](../assets/store/promo-small-440x280.png)
- **大型宣传图块**（`1400×560`）：[`assets/store/promo-marquee-1400x560.png`](../assets/store/promo-marquee-1400x560.png)

上传步骤：运行 `npm run pack` 生成 `release/markdown-exporter-for-gemini-notebook-v1.0.0.zip`，在 Chrome 开发者后台上传该 ZIP、填入英文表单（可补充本页中文展示文案）与对应槽位的图片即可提交审核。
