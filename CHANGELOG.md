# Changelog

All notable changes to **Notebook Exporter for NotebookLM** will be documented in this file.

## [1.0.0] - 2026-12-14

### Added
- Native download button integrated directly beside the "Select all" control in the Sources sidebar, supporting both light and dark themes.
- Single-source export directly as `.md` and multi-source export as `<NotebookTitle>_YYYYMMDD.zip` (with a popup toggle to switch to individual downloads).
- Dual extraction engine: fast read-only same-origin RPC/cache primary engine with automatic DOM view fallback.
- Clean Markdown output preserving headings, emphasis, inline code, lists, GFM tables, and fenced code blocks.
- Chrome `i18n` localization across 17 languages (`ar`, `de`, `en`, `es`, `fr`, `hi`, `id`, `it`, `ja`, `ko`, `pt_BR`, `ru`, `th`, `tr`, `vi`, `zh_CN`, `zh_TW`) with language-agnostic DOM anchor fallback.
- Redesigned minimalist extension icons across `16`, `32`, `48`, and `128` px (`public/icons/`).
- Release packaging script (`npm run pack`), MIT `LICENSE`, `PRIVACY.md`, bilingual documentation, and GitHub Actions CI.
