import type { NoteRecord, SourceMeta } from '../shared/types';

export interface BatchExecuteFrame {
  rpcId: string;
  data: unknown;
}

const UUID_LIKE_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const URL_LIKE_RE = /^https?:\/\//i;

export function extractNotebookIdFromUrl(url: string): string | null {
  if (!url) return null;
  const match = url.match(/\/notebook\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

export function buildBatchExecuteUrl(
  origin: string,
  rpcId: string,
  notebookId: string | null,
  bl?: string,
  fSid?: string,
): string {
  const base = origin.replace(/\/+$/, '');
  const url = new URL(`${base}/_/LabsTailwindUi/data/batchexecute`);
  url.searchParams.set('rpcids', rpcId);
  url.searchParams.set('source-path', notebookId ? `/notebook/${notebookId}` : '/');
  url.searchParams.set('_reqid', String(Math.floor(100000 + Math.random() * 900000)));
  url.searchParams.set('rt', 'c');
  if (bl) {
    url.searchParams.set('bl', bl);
  }
  if (fSid) {
    url.searchParams.set('f.sid', fSid);
  }
  return url.toString();
}

export function buildBatchExecuteBody(
  rpcId: string,
  params: unknown,
  atToken?: string,
): string {
  const innerJson = JSON.stringify(params);
  const fReq = JSON.stringify([[[rpcId, innerJson, null, 'generic']]]);
  const form = new URLSearchParams();
  form.set('f.req', fReq);
  if (atToken) {
    form.set('at', atToken);
  }
  return form.toString();
}

function collectWrbFrames(node: unknown, out: BatchExecuteFrame[]): void {
  if (!Array.isArray(node)) return;
  if (node[0] === 'wrb.fr' && typeof node[1] === 'string') {
    const rpcId = node[1];
    const rawPayload = node[2];
    let parsed: unknown = rawPayload;
    if (typeof rawPayload === 'string') {
      try {
        parsed = JSON.parse(rawPayload);
      } catch {
        parsed = rawPayload;
      }
    }
    out.push({ rpcId, data: parsed });
    return;
  }
  for (const item of node) {
    if (Array.isArray(item)) {
      collectWrbFrames(item, out);
    }
  }
}

export function parseBatchExecuteResponse(rawText: string): BatchExecuteFrame[] {
  if (!rawText || typeof rawText !== 'string') {
    return [];
  }

  let cleaned = rawText.trimStart();
  if (cleaned.startsWith(")]}'")) {
    const firstNewline = cleaned.indexOf('\n');
    cleaned = firstNewline >= 0 ? cleaned.slice(firstNewline + 1) : '';
  }

  const frames: BatchExecuteFrame[] = [];
  const lines = cleaned.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || /^\d+$/.test(line)) {
      continue;
    }
    try {
      const parsed = JSON.parse(line);
      collectWrbFrames(parsed, frames);
    } catch {
      // Skip partial or non-JSON framing chunks
    }
  }

  // Fallback for non-chunked single JSON responses
  if (frames.length === 0 && cleaned.trim()) {
    try {
      const parsed = JSON.parse(cleaned);
      collectWrbFrames(parsed, frames);
    } catch {
      // Ignore unparseable payload
    }
  }

  return frames;
}

function isLikelyId(val: unknown): val is string {
  return (
    typeof val === 'string' &&
    val.length >= 8 &&
    val.length <= 128 &&
    !/\s/.test(val) &&
    !URL_LIKE_RE.test(val)
  );
}

function findFirstUrl(node: unknown, depth = 0): string | undefined {
  if (depth > 4) return undefined;
  if (typeof node === 'string' && URL_LIKE_RE.test(node)) {
    return node;
  }
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findFirstUrl(item, depth + 1);
      if (found) return found;
    }
  }
  return undefined;
}

function tryExtractSourceEntry(entry: unknown): SourceMeta | null {
  if (!Array.isArray(entry) || entry.length < 2) return null;

  // Common pattern: [[id], title, metadata...] or [id, title, ...]
  let id: string | null = null;
  if (Array.isArray(entry[0]) && isLikelyId(entry[0][0])) {
    id = entry[0][0];
  } else if (isLikelyId(entry[0])) {
    id = entry[0];
  }

  if (!id) return null;

  let title: string | null = null;
  for (let i = 1; i < Math.min(entry.length, 6); i += 1) {
    const candidate = entry[i];
    if (typeof candidate === 'string' && candidate.trim() && !UUID_LIKE_RE.test(candidate.trim())) {
      title = candidate.trim();
      break;
    }
  }

  if (!title) return null;

  const url = findFirstUrl(entry[2]) ?? findFirstUrl(entry);
  const meta = Array.isArray(entry[2]) ? entry[2] : undefined;
  const sourceType =
    meta && (typeof meta[4] === 'number' || typeof meta[4] === 'string') ? meta[4] : undefined;

  return { id, title, url, sourceType };
}

export function parseNotebookSources(payload: unknown): {
  notebookTitle: string;
  sources: SourceMeta[];
} {
  let notebookTitle = 'Gemini Notebook';
  const sources: SourceMeta[] = [];
  const seenIds = new Set<string>();

  if (!Array.isArray(payload)) {
    return { notebookTitle, sources };
  }

  // Standard rLM1Ne structure: [ [title, sourcesArray, notebookId, ...], ... ]
  const root = Array.isArray(payload[0]) ? payload[0] : payload;
  if (typeof root[0] === 'string' && root[0].trim()) {
    notebookTitle = root[0].trim();
  } else if (typeof payload[0] === 'string' && payload[0].trim()) {
    notebookTitle = payload[0].trim();
  }

  const scan = (node: unknown, depth = 0): void => {
    if (!Array.isArray(node) || depth > 5) return;
    const maybeSource = tryExtractSourceEntry(node);
    if (maybeSource && !seenIds.has(maybeSource.id)) {
      seenIds.add(maybeSource.id);
      sources.push(maybeSource);
      return;
    }
    for (const child of node) {
      if (Array.isArray(child)) {
        scan(child, depth + 1);
      }
    }
  };

  if (Array.isArray(root[1])) {
    scan(root[1], 0);
  }
  if (sources.length === 0) {
    scan(payload, 0);
  }

  return { notebookTitle, sources };
}

export function parseNotesList(payload: unknown): NoteRecord[] {
  const notes: NoteRecord[] = [];
  const seen = new Set<string>();

  const scan = (node: unknown, depth = 0): void => {
    if (!Array.isArray(node) || depth > 5) return;

    // Typical cFji9 item: [id, [id, content, meta, null, title]] or [id, title, content]
    if (isLikelyId(node[0])) {
      const id = node[0];
      if (!seen.has(id)) {
        if (Array.isArray(node[1])) {
          const inner = node[1];
          const content = typeof inner[1] === 'string' ? inner[1] : '';
          const title =
            typeof inner[4] === 'string' && inner[4].trim()
              ? inner[4].trim()
              : typeof node[2] === 'string' && node[2].trim()
                ? node[2].trim()
                : '';
          if (content || title) {
            seen.add(id);
            notes.push({
              id,
              title: title || `Note ${notes.length + 1}`,
              content,
              isHtml: /<[a-z][\s\S]*>/i.test(content),
            });
            return;
          }
        } else if (typeof node[1] === 'string' && typeof node[2] === 'string') {
          seen.add(id);
          notes.push({
            id,
            title: node[1].trim() || `Note ${notes.length + 1}`,
            content: node[2],
            isHtml: /<[a-z][\s\S]*>/i.test(node[2]),
          });
          return;
        }
      }
    }

    for (const child of node) {
      if (Array.isArray(child)) {
        scan(child, depth + 1);
      }
    }
  };

  scan(payload, 0);
  return notes;
}

function isSkippableMetaString(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (UUID_LIKE_RE.test(trimmed)) return true;
  if (URL_LIKE_RE.test(trimmed) && !/\s/.test(trimmed)) return true;
  if (/^[0-9]+$/.test(trimmed)) return true;
  return false;
}

export function parseSourceFullText(payload: unknown): {
  title?: string;
  content: string;
} {
  if (!payload) {
    return { content: '' };
  }
  if (typeof payload === 'string') {
    return { content: payload.trim() };
  }
  if (!Array.isArray(payload)) {
    return { content: '' };
  }

  let title: string | undefined;
  if (Array.isArray(payload[0]) && typeof payload[0][1] === 'string') {
    title = payload[0][1].trim() || undefined;
  }

  const chunks: string[] = [];
  const seen = new Set<string>();

  const collectText = (node: unknown, depth = 0): void => {
    if (depth > 12) return;
    if (typeof node === 'string') {
      const trimmed = node.trim();
      if (!isSkippableMetaString(trimmed)) {
        // Avoid duplicating the source title if it only appeared as metadata header
        if (!title || trimmed !== title || chunks.length > 0) {
          if (!seen.has(trimmed)) {
            seen.add(trimmed);
            chunks.push(trimmed);
          }
        }
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const child of node) {
        collectText(child, depth + 1);
      }
    }
  };

  // Standard hizoJc puts parsed text blocks at payload[3] (e.g. [[[[start, end, [text...]], ...]]])
  if (payload.length > 3 && payload[3] != null) {
    collectText(payload[3], 0);
  }

  // Fallback: scan remaining payload skipping header metadata [0..2]
  if (chunks.length === 0) {
    const startIdx = payload.length > 3 ? 3 : 0;
    for (let i = startIdx; i < payload.length; i += 1) {
      collectText(payload[i], 0);
    }
  }
  if (chunks.length === 0) {
    collectText(payload, 0);
  }

  return {
    title,
    content: chunks.join('\n\n').replace(/\n{3,}/g, '\n\n').trim(),
  };
}
