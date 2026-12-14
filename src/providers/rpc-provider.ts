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
}

export interface ProgressCallback {
  (done: number, total: number): void;
}

const RPC_CONCURRENCY = 3;

function matchByTitle<T extends { title: string }>(
  checkedTitle: string,
  candidates: T[],
  usedIndices: Set<number>,
): { item: T; index: number } | null {
  const target = normalizeMatchTitle(checkedTitle);
  if (!target) return null;

  // 1. Exact normalized match
  for (let i = 0; i < candidates.length; i += 1) {
    if (usedIndices.has(i)) continue;
    if (normalizeMatchTitle(candidates[i].title) === target) {
      return { item: candidates[i], index: i };
    }
  }

  // 2. Prefix / containment match
  for (let i = 0; i < candidates.length; i += 1) {
    if (usedIndices.has(i)) continue;
    const cand = normalizeMatchTitle(candidates[i].title);
    if (cand && (cand.includes(target) || target.includes(cand))) {
      return { item: candidates[i], index: i };
    }
  }

  return null;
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

  if (
    selection.selectAllChecked &&
    (index.sources.length > 0 || index.notes.length > 0)
  ) {
    matchedSources.push(...index.sources);
    matchedNotes.push(...index.notes);
  } else {
    const usedSourceIdx = new Set<number>();
    const usedNoteIdx = new Set<number>();

    for (const item of selection.checkedItems) {
      const srcMatch = matchByTitle(item.title, index.sources, usedSourceIdx);
      if (srcMatch) {
        usedSourceIdx.add(srcMatch.index);
        matchedSources.push(srcMatch.item);
        continue;
      }

      const noteMatch = matchByTitle(item.title, index.notes, usedNoteIdx);
      if (noteMatch) {
        usedNoteIdx.add(noteMatch.index);
        matchedNotes.push(noteMatch.item);
        continue;
      }

      unmatchedItems.push(item);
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
  };
}
