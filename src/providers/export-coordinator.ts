import { formatDocumentMarkdown } from '../core/markdown';
import {
  buildZipFilename,
  createZipBlob,
  deduplicateFilename,
  triggerBrowserDownload,
} from '../core/packager';
import { t } from '../shared/i18n';
import type { ExportSettings, ExportedDoc, SelectionState } from '../shared/types';
import { extractViaDom } from './dom-provider';
import { extractViaRpc, type ProgressCallback } from './rpc-provider';

export interface ExportResult {
  exportedCount: number;
  packedAsZip: boolean;
  filename: string;
  usedFallbackDom: boolean;
}

function getNotebookTitleFromDocument(): string {
  const titleEl = document.querySelector(
    'h1, [class*="notebook-title"], input[aria-label*="标题"], input[aria-label*="title" i]',
  );
  if (titleEl instanceof HTMLInputElement && titleEl.value.trim()) {
    return titleEl.value.trim();
  }
  const text = (titleEl?.textContent ?? '').trim();
  if (text && text !== '来源' && text !== 'Sources') {
    return text;
  }
  const docTitle = document.title.replace(/\s*[-–—]\s*(NotebookLM|Gemini Notebook).*$/i, '').trim();
  return docTitle || 'Gemini Notebook';
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runExport(
  selection: SelectionState,
  settings: ExportSettings,
  onProgress?: ProgressCallback,
  signal?: AbortSignal,
): Promise<ExportResult> {
  if (selection.checkedItems.length === 0 && !selection.selectAllChecked) {
    throw new Error(t('selectAtLeastOne'));
  }

  let notebookTitle = getNotebookTitleFromDocument();
  let docs: ExportedDoc[] = [];
  let usedFallbackDom = false;

  if (settings.extractMode === 'dom') {
    docs = await extractViaDom(selection.checkedItems, notebookTitle, onProgress, signal);
  } else {
    try {
      const rpcRes = await extractViaRpc(selection, onProgress, signal);
      if (rpcRes.notebookTitle && rpcRes.notebookTitle !== 'Gemini Notebook') {
        notebookTitle = rpcRes.notebookTitle;
      }
      docs = rpcRes.docs;

      // In auto mode, fall back to DOM for anything RPC missed or if RPC returned 0 docs
      if (settings.extractMode === 'auto') {
        const remaining =
          docs.length === 0 ? selection.checkedItems : rpcRes.unmatchedItems;
        if (remaining.length > 0 && !signal?.aborted) {
          const domDocs = await extractViaDom(remaining, notebookTitle, onProgress, signal);
          if (domDocs.length > 0) {
            usedFallbackDom = true;
            docs.push(...domDocs);
          }
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      if (settings.extractMode === 'rpc') {
        throw err;
      }
      usedFallbackDom = true;
      docs = await extractViaDom(selection.checkedItems, notebookTitle, onProgress, signal);
    }
  }

  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  if (docs.length === 0) {
    throw new Error(t('noExtractableContent'));
  }

  const nowIso = new Date().toISOString();
  const formattedFiles = docs.map((doc) => ({
    filenameBase: doc.title || 'Untitled',
    content: formatDocumentMarkdown(
      {
        ...doc,
        notebookTitle: doc.notebookTitle || notebookTitle,
        exportedAt: doc.exportedAt || nowIso,
      },
      settings.includeFrontmatter,
    ),
  }));

  // Single document: always download .md directly without wrapping in a zip
  if (formattedFiles.length === 1) {
    const used = new Set<string>();
    const filename = deduplicateFilename(formattedFiles[0].filenameBase, '.md', used);
    const blob = new Blob([formattedFiles[0].content], {
      type: 'text/markdown;charset=utf-8',
    });
    triggerBrowserDownload(blob, filename);
    return {
      exportedCount: 1,
      packedAsZip: false,
      filename,
      usedFallbackDom,
    };
  }

  if (settings.packAsZip) {
    const zipFilename = buildZipFilename(notebookTitle);
    const zipBlob = await createZipBlob(formattedFiles);
    triggerBrowserDownload(zipBlob, zipFilename);
    return {
      exportedCount: formattedFiles.length,
      packedAsZip: true,
      filename: zipFilename,
      usedFallbackDom,
    };
  }

  // Multi-file direct download when packAsZip is disabled
  const used = new Set<string>();
  let firstFilename = '';
  for (let i = 0; i < formattedFiles.length; i += 1) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const file = formattedFiles[i];
    const filename = deduplicateFilename(file.filenameBase, '.md', used);
    if (!firstFilename) firstFilename = filename;
    const blob = new Blob([file.content], { type: 'text/markdown;charset=utf-8' });
    triggerBrowserDownload(blob, filename);
    if (i < formattedFiles.length - 1) {
      await sleep(160);
    }
  }

  return {
    exportedCount: formattedFiles.length,
    packedAsZip: false,
    filename: firstFilename,
    usedFallbackDom,
  };
}
