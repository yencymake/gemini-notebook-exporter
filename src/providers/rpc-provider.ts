import { htmlToMarkdown } from '../core/markdown';
import { normalizeMatchTitle } from '../content/dom-locator';
import type {
  CheckedDomItem,
  ExportedDoc,
  NoteRecord,
  NotebookIndex,
  SelectionState,
  SourceMeta,
} from '../shared/types';
import { fetchNotebookIndex, fetchSourceContent } from './bridge-client';

export interface RpcExtractionResult {
  notebookTitle: string;
  docs: ExportedDoc[];
  unmatchedItems: CheckedDomItem[];
  unresolvedGroupHeaders: CheckedDomItem[];
}

export interface ProgressCallback {
  (done: number, total: number): void;
}

const RPC_CONCURRENCY = 3;

function matchExactByTitle<T extends { title: string }>(
  checkedTitle: string,
  candidates: T[],
  usedIndices: Set<number>,
): { item: T; index: number } | null {
  const target = normalizeMatchTitle(checkedTitle);
  if (!target) return null;

  for (let i = 0; i < candidates.length; i += 1) {
    if (usedIndices.has(i)) continue;
    if (normalizeMatchTitle(candidates[i].title) === target) {
      return { item: candidates[i], index: i };
    }
  }
  return null;
}

function matchContainsByTitle<T extends { title: string }>(
  checkedTitle: string,
  candidates: T[],
  usedIndices: Set<number>,
): { item: T; index: number } | null {
  const target = normalizeMatchTitle(checkedTitle);
  if (!target) return null;

  for (let i = 0; i < candidates.length; i += 1) {
    if (usedIndices.has(i)) continue;
    const cand = normalizeMatchTitle(candidates[i].title);
    if (cand && (cand.includes(target) || target.includes(cand))) {
      return { item: candidates[i], index: i };
    }
  }
  return null;
}

function matchTitlesTwoPass<T extends { title: string }, Q>(
  queries: Q[],
  getTitle: (query: Q) => string,
  candidates: T[],
  usedIndices: Set<number>,
): { matched: Array<{ query: Q; item: T; index: number }>; unmatched: Q[] } {
  const matched: Array<{ query: Q; item: T; index: number }> = [];
  const pending: Q[] = [];

  // Pass 1: exact normalized title match
  for (const query of queries) {
    const exact = matchExactByTitle(getTitle(query), candidates, usedIndices);
    if (exact) {
      usedIndices.add(exact.index);
      matched.push({ query, item: exact.item, index: exact.index });
    } else {
      pending.push(query);
    }
  }

  // Pass 2: prefix / containment match for remaining items
  const unmatched: Q[] = [];
  for (const query of pending) {
    const partial = matchContainsByTitle(getTitle(query), candidates, usedIndices);
    if (partial) {
      usedIndices.add(partial.index);
      matched.push({ query, item: partial.item, index: partial.index });
    } else {
      unmatched.push(query);
    }
  }

  return { matched, unmatched };
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
  signal?: AbortSignal,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIdx = 0;

  async function next(): Promise<void> {
    while (nextIdx < items.length) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      const current = nextIdx;
      nextIdx += 1;
      results[current] = await worker(items[current], current);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => next());
  await Promise.all(workers);
  return results;
}

export async function extractViaRpc(
  selection: SelectionState,
  onProgress?: ProgressCallback,
  signal?: AbortSignal,
): Promise<RpcExtractionResult> {
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const index: NotebookIndex = await fetchNotebookIndex();
  const matchedSources: SourceMeta[] = [];
  const matchedNotes: NoteRecord[] = [];
  const unmatchedItems: CheckedDomItem[] = [];
  const unresolvedGroupHeaders: CheckedDomItem[] = [];

  if (
    selection.selectAllChecked &&
    (index.sources.length > 0 || index.notes.length > 0)
  ) {
    matchedSources.push(...index.sources);
    matchedNotes.push(...index.notes);
  } else {
    const usedSourceIdx = new Set<number>();
    const usedNoteIdx = new Set<number>();

    const checkedRegular = selection.checkedItems.filter((item) => !item.isGroupHeader);
    const checkedGroups = selection.checkedItems.filter((item) => item.isGroupHeader);

    const srcPass = matchTitlesTwoPass(
      checkedRegular,
      (item) => item.title,
      index.sources,
      usedSourceIdx,
    );
    for (const m of srcPass.matched) {
      matchedSources.push(m.item);
    }

    const notePass = matchTitlesTwoPass(
      srcPass.unmatched,
      (item) => item.title,
      index.notes,
      usedNoteIdx,
    );
    for (const m of notePass.matched) {
      matchedNotes.push(m.item);
    }
    unmatchedItems.push(...notePass.unmatched);

    if (checkedGroups.length > 0) {
      // Match all visible non-group DOM titles against a fresh index set first,
      // then union already-matched checked regular indices so checked items don't get matched twice.
      const visibleSourceIdx = new Set<number>();
      matchTitlesTwoPass(
        selection.visibleSourceTitles ?? [],
        (title) => title,
        index.sources,
        visibleSourceIdx,
      );
      for (const idx of usedSourceIdx) {
        visibleSourceIdx.add(idx);
      }

      const hiddenSources: Array<{ source: SourceMeta; index: number }> = [];
      for (let i = 0; i < index.sources.length; i += 1) {
        if (!visibleSourceIdx.has(i)) {
          hiddenSources.push({ source: index.sources[i], index: i });
        }
      }

      const collapsedCheckedGroups = checkedGroups.filter((g) => !g.isExpanded);
      const targetGroups =
        collapsedCheckedGroups.length > 0
          ? collapsedCheckedGroups
          : checkedRegular.length === 0 && hiddenSources.length > 0
            ? checkedGroups
            : [];

      if (targetGroups.length > 0 && hiddenSources.length > 0) {
        const expectedHiddenCount = targetGroups.reduce(
          (sum, g) => sum + (g.groupCount ?? 0),
          0,
        );
        const uncheckedCollapsedCount = selection.uncheckedCollapsedGroupCount ?? 0;

        if (
          uncheckedCollapsedCount === 0 &&
          expectedHiddenCount > 0 &&
          hiddenSources.length <= expectedHiddenCount
        ) {
          for (const h of hiddenSources) {
            usedSourceIdx.add(h.index);
            matchedSources.push(h.source);
          }
        } else {
          unresolvedGroupHeaders.push(...targetGroups);
        }
      }
    }
  }

  const total = matchedSources.length + matchedNotes.length;
  let completed = 0;
  onProgress?.(0, total);

  const docs: ExportedDoc[] = [];

  for (const note of matchedNotes) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const md = note.isHtml ? htmlToMarkdown(note.content) : note.content.trim();
    if (md) {
      docs.push({
        id: note.id,
        title: note.title,
        markdown: md,
        notebookTitle: index.notebookTitle,
      });
    }
    completed += 1;
    onProgress?.(completed, total);
  }

  if (matchedSources.length > 0) {
    const fetchedDocs = await runWithConcurrency(
      matchedSources,
      RPC_CONCURRENCY,
      async (src) => {
        try {
          const res = await fetchSourceContent(src.id, index.notebookId);
          const md = res.isMarkdown ? res.content.trim() : htmlToMarkdown(res.content);
          completed += 1;
          onProgress?.(completed, total);
          if (!md) return null;
          return {
            id: src.id,
            title: res.title || src.title,
            markdown: md,
            sourceUrl: src.url,
            notebookTitle: index.notebookTitle,
          } satisfies ExportedDoc;
        } catch {
          completed += 1;
          onProgress?.(completed, total);
          return null;
        }
      },
      signal,
    );

    for (const doc of fetchedDocs) {
      if (doc) {
        docs.push(doc);
      }
    }
  }

  return {
    notebookTitle: index.notebookTitle,
    docs,
    unmatchedItems,
    unresolvedGroupHeaders,
  };
}
