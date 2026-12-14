import { htmlToMarkdown } from '../core/markdown';
import type { CheckedDomItem, ExportedDoc } from '../shared/types';
import type { ProgressCallback } from './rpc-provider';

const PREVIEW_SELECTORS = [
  '.source-viewer-content',
  '.source-guide-content',
  '[class*="source-viewer"]',
  '[class*="source-content"]',
  '[class*="document-viewer"]',
  '[class*="artifact-viewer"]',
];

const BACK_BUTTON_SELECTORS = [
  'button[aria-label*="返回"]',
  'button[aria-label*="关闭"]',
  'button[aria-label*="Back" i]',
  'button[aria-label*="Close" i]',
  '[class*="source-viewer"] button',
];

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function findPreviewContainer(): HTMLElement | null {
  for (const selector of PREVIEW_SELECTORS) {
    const el = document.querySelector(selector);
    if (el instanceof HTMLElement && (el.textContent ?? '').trim().length > 0) {
      return el;
    }
  }
  return null;
}

function findClickTarget(row: HTMLElement): HTMLElement {
  const titleEl = row.querySelector(
    '[class*="title"], [class*="name"], span:not(:empty), a',
  );
  if (
    titleEl instanceof HTMLElement &&
    !titleEl.closest('mat-checkbox, [role="checkbox"], button')
  ) {
    return titleEl;
  }
  return row;
}

async function waitForPreviewChange(
  previousText: string,
  signal?: AbortSignal,
): Promise<HTMLElement | null> {
  const maxAttempts = 20;
  for (let i = 0; i < maxAttempts; i += 1) {
    await sleep(150, signal);
    const container = findPreviewContainer();
    if (container) {
      const text = (container.textContent ?? '').trim();
      if (text.length > 0 && (text !== previousText || i >= 4)) {
        return container;
      }
    }
  }
  return findPreviewContainer();
}

function tryClosePreview(): void {
  for (const selector of BACK_BUTTON_SELECTORS) {
    const btn = document.querySelector(selector);
    if (btn instanceof HTMLElement) {
      btn.click();
      return;
    }
  }
}

export async function extractViaDom(
  items: CheckedDomItem[],
  notebookTitle: string,
  onProgress?: ProgressCallback,
  signal?: AbortSignal,
): Promise<ExportedDoc[]> {
  const docs: ExportedDoc[] = [];
  const total = items.length;
  onProgress?.(0, total);

  for (let i = 0; i < items.length; i += 1) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const item = items[i];
    if (!item.rowElement || item.isGroupHeader) {
      onProgress?.(i + 1, total);
      continue;
    }

    const prevText = (findPreviewContainer()?.textContent ?? '').trim();
    const target = findClickTarget(item.rowElement);
    target.click();

    const previewEl = await waitForPreviewChange(prevText, signal);
    if (previewEl) {
      const md = htmlToMarkdown(previewEl);
      if (md) {
        docs.push({
          title: item.title,
          markdown: md,
          notebookTitle,
        });
      }
      tryClosePreview();
      await sleep(120, signal);
    }

    onProgress?.(i + 1, total);
  }

  return docs;
}
