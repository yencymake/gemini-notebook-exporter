import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';
import type { ExportedDoc } from '../shared/types';

const NOISE_SELECTORS = [
  'button',
  'mat-icon',
  '.material-icons',
  '.material-symbols-outlined',
  '.material-symbols-rounded',
  '[role="button"]',
  '[aria-hidden="true"]',
  'svg',
  'style',
  'script',
  'noscript',
];

function createTurndownService(): TurndownService {
  const service = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    bulletListMarker: '-',
    emDelimiter: '*',
    strongDelimiter: '**',
    hr: '---',
  });

  service.use(gfm);

  // Preserve KaTeX / MathJax TeX source before text extraction duplicates rendered glyphs
  service.addRule('mathTex', {
    filter: (node) => {
      if (!(node instanceof Element)) return false;
      return (
        node.classList.contains('katex') ||
        node.classList.contains('katex-display') ||
        node.tagName.toLowerCase() === 'math' ||
        Boolean(node.querySelector('annotation[encoding="application/x-tex"]'))
      );
    },
    replacement: (_content, node) => {
      if (!(node instanceof Element)) return '';
      const annotation = node.querySelector('annotation[encoding="application/x-tex"]');
      const tex = annotation?.textContent?.trim();
      if (!tex) {
        return node.textContent?.trim() ?? '';
      }
      const isDisplay =
        node.classList.contains('katex-display') ||
        node.getAttribute('display') === 'block' ||
        node.tagName.toLowerCase() === 'div';
      return isDisplay ? `\n\n$$\n${tex}\n$$\n\n` : `$${tex}$`;
    },
  });

  // Preserve code block language hints
  service.addRule('fencedCodeWithLang', {
    filter: (node) =>
      node.nodeName === 'PRE' && Boolean(node.firstElementChild?.nodeName === 'CODE'),
    replacement: (_content, node) => {
      const codeEl = (node as Element).querySelector('code');
      if (!codeEl) return '';
      const className = codeEl.getAttribute('class') ?? '';
      const langMatch = className.match(/(?:language-|lang-)([a-zA-Z0-9_+-]+)/);
      const lang = langMatch ? langMatch[1] : '';
      const codeText = (codeEl.textContent ?? '').replace(/\n$/, '');
      return `\n\n\`\`\`${lang}\n${codeText}\n\`\`\`\n\n`;
    },
  });

  return service;
}

const turndown = createTurndownService();

export function cleanClonedElement(element: Element): Element {
  const clone = element.cloneNode(true) as Element;
  for (const selector of NOISE_SELECTORS) {
    const matches = clone.querySelectorAll(selector);
    for (const node of matches) {
      // Keep <annotation> inside KaTeX/MathML even if ancestors have aria-hidden="true"
      if (node.closest('.katex, .katex-display, math')) {
        continue;
      }
      node.remove();
    }
  }
  return clone;
}

export function htmlToMarkdown(input: string | Element): string {
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return '';
    if (!/<[a-z][\s\S]*>/i.test(trimmed)) {
      return trimmed.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n');
    }
    if (typeof DOMParser !== 'undefined') {
      const doc = new DOMParser().parseFromString(`<div>${trimmed}</div>`, 'text/html');
      const root = doc.body.firstElementChild;
      if (root) {
        const cleaned = cleanClonedElement(root);
        return turndown.turndown(cleaned.innerHTML).replace(/\n{3,}/g, '\n\n').trim();
      }
    }
    return turndown.turndown(trimmed).replace(/\n{3,}/g, '\n\n').trim();
  }

  const cleaned = cleanClonedElement(input);
  return turndown.turndown(cleaned.innerHTML).replace(/\n{3,}/g, '\n\n').trim();
}

function escapeYamlString(value: string): string {
  const normalized = value.replace(/\r?\n/g, ' ').trim();
  if (/[:#[\]{}&*!|>'"%@`]/.test(normalized) || normalized === '') {
    return `"${normalized.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  }
  return `"${normalized}"`;
}

function isInternalTempUrl(url: string): boolean {
  return /^https?:\/\/contribution\.usercontent\.google\.com\/download/i.test(url.trim());
}

export function formatDocumentMarkdown(doc: ExportedDoc, includeFrontmatter: boolean): string {
  const sections: string[] = [];
  const exportedAt = doc.exportedAt ?? new Date().toISOString();

  if (includeFrontmatter) {
    const lines = ['---', `title: ${escapeYamlString(doc.title || 'Untitled')}`];
    if (doc.notebookTitle) {
      lines.push(`notebook: ${escapeYamlString(doc.notebookTitle)}`);
    }
    if (doc.sourceUrl && !isInternalTempUrl(doc.sourceUrl)) {
      lines.push(`source_url: ${escapeYamlString(doc.sourceUrl)}`);
    }
    lines.push(`exported_at: ${escapeYamlString(exportedAt)}`);
    lines.push('---');
    sections.push(lines.join('\n'));
  }

  const body = (doc.markdown ?? '').trim();
  const hasTopHeading = /^#\s+/.test(body);
  if (!hasTopHeading && doc.title) {
    sections.push(`# ${doc.title.trim()}`);
  }
  if (body) {
    sections.push(body);
  }

  return `${sections.join('\n\n').trim()}\n`;
}
