// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { formatDocumentMarkdown, htmlToMarkdown } from '../src/core/markdown';

describe('markdown conversion and cleaning', () => {
  it('strips material icons, action buttons, and preserves tables & fenced code blocks', () => {
    const container = document.createElement('div');
    container.innerHTML = `
      <div>
        <button type="button"><mat-icon>content_copy</mat-icon>复制</button>
        <span class="material-symbols-outlined">download</span>
        <h2>系统架构</h2>
        <p>核心结论如下：</p>
        <table>
          <thead><tr><th>模块</th><th>职责</th></tr></thead>
          <tbody><tr><td>Bridge</td><td>通信</td></tr></tbody>
        </table>
        <pre><code class="language-ts">const x = 1;</code></pre>
      </div>
    `;

    const md = htmlToMarkdown(container);
    expect(md).not.toContain('content_copy');
    expect(md).not.toContain('复制');
    expect(md).not.toContain('download');
    expect(md).toContain('## 系统架构');
    expect(md).toContain('| 模块 | 职责 |');
    expect(md).toContain('```ts\nconst x = 1;\n```');
  });

  it('extracts KaTeX TeX annotations cleanly without duplicating rendered glyphs', () => {
    const html = `
      <p>
        公式为
        <span class="katex">
          <span class="katex-mathml">
            <math><semantics><mrow><msup><mi>E</mi><mn>2</mn></msup></mrow><annotation encoding="application/x-tex">E = mc^2</annotation></semantics></math>
          </span>
          <span class="katex-html" aria-hidden="true">E=mc2</span>
        </span>
        。
      </p>
    `;
    const md = htmlToMarkdown(html);
    expect(md).toContain('$E = mc^2$');
    expect(md).not.toContain('E=mc2');
  });

  it('formats Markdown document with YAML frontmatter and auto top-level heading', () => {
    const formatted = formatDocumentMarkdown(
      {
        title: 'API: 设计规范',
        notebookTitle: '项目资料库',
        sourceUrl: 'https://example.com/spec',
        exportedAt: '2026-12-14T08:00:00.000Z',
        markdown: '正文第一段。',
      },
      true,
    );

    expect(formatted).toContain('---');
    expect(formatted).toContain('title: "API: 设计规范"');
    expect(formatted).toContain('source_url: "https://example.com/spec"');
    expect(formatted).not.toContain('notebook:');
    expect(formatted).not.toContain('exported_at:');
    expect(formatted).toContain('# API: 设计规范');
    expect(formatted).toContain('正文第一段。');

    const withoutFrontmatter = formatDocumentMarkdown(
      {
        title: '已有标题',
        markdown: '# 已有标题\n\n正文。',
      },
      false,
    );
    expect(withoutFrontmatter).toBe('# 已有标题\n\n正文。\n');

    const withInternalTempUrl = formatDocumentMarkdown(
      {
        title: '内部上传文档',
        notebookTitle: '测试库',
        sourceUrl:
          'https://contribution.usercontent.google.com/download?c=Cgpub3RlYm9va2xt&filename=test.md',
        exportedAt: '2026-12-14T10:00:00.000Z',
        markdown: '# 内部上传文档\n\n正文。',
      },
      true,
    );
    expect(withInternalTempUrl).not.toContain('source_url:');
    expect(withInternalTempUrl).not.toContain('contribution.usercontent.google.com');
  });
});
