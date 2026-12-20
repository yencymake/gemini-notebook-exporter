# Changelog

All notable changes to **Markdown Exporter for Gemini Notebook** will be documented in this file.

## [1.0.1] - 2026-12-20

### Fixed
- Supported exporting collapsed conversation groups (e.g. `Gemini 的对话 (N 条)`) directly without requiring manual expansion.
- Fixed badge count and export progress for collapsed and expanded groups to avoid under-counting or double-counting.
- Added safe temporary expand-collect-restore fallback when multiple collapsed groups prevent unambiguous silent matching.

## [1.0.0] - 2026-12-15

### Added
- Native download button integrated directly beside "Select all" in the Gemini Notebook (formerly NotebookLM) Sources sidebar, supporting both light and dark themes.
- Single-source export directly as `.md` and multi-source export as `<NotebookTitle>_YYYYMMDD.zip` (with a popup toggle for individual downloads).
- Fast, silent background extraction that preserves current reading without tab flickering.
- Clean Markdown output preserving headings, emphasis, inline code, lists, GFM tables, and fenced code blocks.
- 100% local in-browser processing with zero tracking or external data transmission.
