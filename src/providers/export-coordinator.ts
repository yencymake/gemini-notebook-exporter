import {
  findGroupExpandToggle,
  getSelectionState,
} from '../content/dom-locator';
import { formatDocumentMarkdown } from '../core/markdown';
import {
  buildZipFilename,
  createZipBlob,
  deduplicateFilename,
  triggerBrowserDownload,
} from '../core/packager';
import { t } from '../shared/i18n';
import type {
  CheckedDomItem,
  ExportSettings,
  ExportedDoc,
  SelectionState,
} from '../shared/types';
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

async function expandGroupsAndCollectCheckedItems(
  groupHeaders: CheckedDomItem[],
  baselineSelection: SelectionState,
  signal?: AbortSignal,
): Promise<CheckedDomItem[]> {
  const baselineRowSet = new Set<HTMLElement>();
  for (const item of baselineSelection.checkedItems) {
    if (item.rowElement) {
      baselineRowSet.add(item.rowElement);
    }
  }

  const collected: CheckedDomItem[] = [];
  const collectedRowSet = new Set<HTMLElement>();

  for (const group of groupHeaders) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    if (!group.rowElement) continue;

    const toggle = findGroupExpandToggle(group.rowElement);
    if (!toggle) continue;

    const expectedCount =
      group.groupCount && group.groupCount > 0 ? group.groupCount : undefined;
    let newlyFound: CheckedDomItem[] = [];

    toggle.click();
    try {
      let lastCount = 0;
      let stableTicks = 0;
      const maxAttempts = 15;

      for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        await sleep(100, signal);
        const current = getSelectionState(document);
        newlyFound = current.checkedItems.filter(
          (item) =>
            !item.isGroupHeader &&
            item.rowElement &&
            !baselineRowSet.has(item.rowElement) &&
            !collectedRowSet.has(item.rowElement),
        );

        if (expectedCount != null && newlyFound.length >= expectedCount) {
          break;
        }
        if (newlyFound.length > 0) {
          if (newlyFound.length === lastCount) {
            stableTicks += 1;
            if (stableTicks >= 2) {
              break;
            }
          } else {
            lastCount = newlyFound.length;
            stableTicks = 0;
          }
        }
      }
    } finally {
      toggle.click();
    }

    for (const item of newlyFound) {
      if (item.rowElement) {
        collectedRowSet.add(item.rowElement);
      }
      collected.push(item);
    }
  }

  return collected;
}

function appendUniqueDocs(target: ExportedDoc[], incoming: ExportedDoc[]): void {
  const seenIds = new Set<string>();
  for (const doc of target) {
    if (doc.id) seenIds.add(doc.id);
  }
  for (const doc of incoming) {
    if (doc.id && seenIds.has(doc.id)) continue;
    if (doc.id) seenIds.add(doc.id);
    target.push(doc);
  }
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
      const unmatchedForDom = rpcRes.unmatchedItems.filter((item) => !item.isGroupHeader);
      let expandedChildItems: CheckedDomItem[] = [];

      if (rpcRes.unresolvedGroupHeaders.length > 0 && !signal?.aborted) {
        expandedChildItems = await expandGroupsAndCollectCheckedItems(
          rpcRes.unresolvedGroupHeaders,
          selection,
          signal,
        );
        if (expandedChildItems.length > 0 && !signal?.aborted) {
          const expandedSelection: SelectionState = {
            hasSelectAll: selection.hasSelectAll,
            selectAllChecked: false,
            totalRows: expandedChildItems.length,
            checkedItems: expandedChildItems,
            selectedCount: expandedChildItems.length,
            visibleSourceTitles: expandedChildItems.map((item) => item.title),
            uncheckedCollapsedGroupCount: 0,
          };
          const expandedRpcRes = await extractViaRpc(
            expandedSelection,
            onProgress,
            signal,
          );
          if (
            expandedRpcRes.notebookTitle &&
            expandedRpcRes.notebookTitle !== 'Gemini Notebook'
          ) {
            notebookTitle = expandedRpcRes.notebookTitle;
          }
          appendUniqueDocs(docs, expandedRpcRes.docs);
          unmatchedForDom.push(
            ...expandedRpcRes.unmatchedItems.filter((item) => !item.isGroupHeader),
          );
        }
      }

      // In auto mode, fall back to DOM for anything RPC missed or if RPC returned 0 docs
      if (settings.extractMode === 'auto') {
        const remaining =
          docs.length === 0
            ? (expandedChildItems.length > 0
                ? [
                    ...selection.checkedItems.filter((item) => !item.isGroupHeader),
                    ...expandedChildItems,
                  ]
                : selection.checkedItems.filter((item) => !item.isGroupHeader))
            : unmatchedForDom;
        if (remaining.length > 0 && !signal?.aborted) {
          const domDocs = await extractViaDom(remaining, notebookTitle, onProgress, signal);
          if (domDocs.length > 0) {
            usedFallbackDom = true;
            appendUniqueDocs(docs, domDocs);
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
