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

interface StyledRun {
  text: string;
  bold: boolean;
  italic: boolean;
  strike: boolean;
  code: boolean;
}

interface RenderedBlock {
  kind: 'heading' | 'list' | 'table' | 'hr' | 'code' | 'paragraph';
  text: string;
  listIndentLevel?: number;
  listOrdered?: boolean;
}

function isSkippableMetaString(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (UUID_LIKE_RE.test(trimmed)) return true;
  if (URL_LIKE_RE.test(trimmed) && !/\s/.test(trimmed)) return true;
  return false;
}

function unwrapBlockContainer(node: unknown): unknown[] {
  let curr: unknown = node;
  for (let i = 0; i < 2; i += 1) {
    if (
      Array.isArray(curr) &&
      curr.length === 1 &&
      Array.isArray(curr[0]) &&
      typeof curr[0][0] !== 'number'
    ) {
      curr = curr[0];
    } else {
      break;
    }
  }
  return Array.isArray(curr) ? curr : [];
}

function collectInlineStrings(node: unknown, out: string[], depth = 0): void {
  if (depth > 14) return;
  if (typeof node === 'string') {
    if (!isSkippableMetaString(node)) {
      out.push(node.replace(/\r\n/g, '\n'));
    }
    return;
  }
  if (Array.isArray(node)) {
    for (const child of node) {
      collectInlineStrings(child, out, depth + 1);
    }
  }
}

function normalizeBlockText(rawBlock: string): string {
  const trimmed = rawBlock.trim();
  if (!trimmed) return '';
  if (/^[-_*]{10,}$/.test(trimmed)) {
    return '---';
  }
  return trimmed;
}

function isAstRunTuple(item: unknown): item is [number, number, [string, unknown[]?]] {
  return (
    Array.isArray(item) &&
    typeof item[0] === 'number' &&
    typeof item[1] === 'number' &&
    Array.isArray(item[2]) &&
    typeof item[2][0] === 'string'
  );
}

function parseStyledRuns(runsArray: unknown[]): StyledRun[] | null {
  if (runsArray.length === 0) return null;
  const runs: StyledRun[] = [];
  for (const item of runsArray) {
    if (!isAstRunTuple(item)) {
      return null;
    }
    const text = item[2][0].replace(/\r\n/g, '\n');
    const flags = Array.isArray(item[2][1]) ? item[2][1] : [];
    runs.push({
      text,
      bold: flags[0] === true,
      italic: flags[1] === true,
      strike: flags[3] === true,
      code: flags[7] === true,
    });
  }
  return runs;
}

function wrapDelimiterPreservingEdges(content: string, delimiter: string): string {
  if (!content.trim()) return content;
  const match = content.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!match) return `${delimiter}${content}${delimiter}`;
  const [, lead, core, trail] = match;
  if (!core) return content;
  return `${lead}${delimiter}${core}${delimiter}${trail}`;
}

function formatInlineCode(text: string): string {
  if (!text.trim()) return text;
  const match = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
  const lead = match?.[1] ?? '';
  const core = match?.[2] ?? text;
  const trail = match?.[3] ?? '';
  if (!core) return text;

  const backtickRuns = core.match(/`+/g) ?? [];
  const maxBackticks = backtickRuns.reduce((max, s) => Math.max(max, s.length), 0);
  const fence = '`'.repeat(maxBackticks + 1);
  const needsPadding = core.startsWith('`') || core.endsWith('`');
  const inner = needsPadding ? ` ${core} ` : core;
  return `${lead}${fence}${inner}${fence}${trail}`;
}

function renderRunsByFlag(
  runs: StyledRun[],
  flagOrder: Array<'bold' | 'italic' | 'strike'>,
): string {
  if (runs.length === 0) return '';
  if (flagOrder.length === 0) {
    return runs.map((r) => (r.code ? formatInlineCode(r.text) : r.text)).join('');
  }

  const [flag, ...rest] = flagOrder;
  const parts: string[] = [];
  let i = 0;

  while (i < runs.length) {
    const active = runs[i][flag];
    let j = i + 1;
    while (j < runs.length && runs[j][flag] === active) {
      j += 1;
    }
    const group = runs.slice(i, j);
    const rendered = renderRunsByFlag(group, rest);
    if (active) {
      const delimiter = flag === 'bold' ? '**' : flag === 'italic' ? '*' : '~~';
      parts.push(wrapDelimiterPreservingEdges(rendered, delimiter));
    } else {
      parts.push(rendered);
    }
    i = j;
  }

  return parts.join('');
}

function renderInlineRuns(runs: StyledRun[]): string {
  return renderRunsByFlag(runs, ['bold', 'italic', 'strike']);
}

function renderParagraphAstBlock(block: unknown[]): RenderedBlock | null {
  const paraData = block[2];
  if (!Array.isArray(paraData)) return null;

  const runsCandidate = Array.isArray(paraData[0]) ? paraData[0] : null;
  const runs = runsCandidate ? parseStyledRuns(runsCandidate) : null;

  if (!runs) {
    const fallbackParts: string[] = [];
    collectInlineStrings(block, fallbackParts, 0);
    const normalized = normalizeBlockText(fallbackParts.join(''));
    return normalized ? { kind: 'paragraph', text: normalized } : null;
  }

  const blockStyle = Array.isArray(paraData[1]) ? paraData[1] : null;
  const typeCode = blockStyle && typeof blockStyle[1] === 'number' ? blockStyle[1] : null;
  const listRaw = Array.isArray(paraData[3]) ? paraData[3] : null;
  const listMeta =
    listRaw && listRaw[3] && typeof listRaw[3] === 'object'
      ? (listRaw[3] as Record<string, unknown>)
      : null;

  const plainJoined = runs.map((r) => r.text).join('');
  const trimmedPlain = plainJoined.trim();
  if (!trimmedPlain) return null;

  // Horizontal rule block (e.g. "\n----------------...")
  if (typeCode == null && !listMeta && /^[-_*]{10,}$/.test(trimmedPlain)) {
    return { kind: 'hr', text: '---' };
  }

  // Heading block: 8 -> H1 .. 13 -> H6
  if (typeCode != null && typeCode >= 8 && typeCode <= 13 && !listMeta) {
    const level = typeCode - 7;
    let headingText = renderInlineRuns(runs).trim();
    if (
      headingText.startsWith('**') &&
      headingText.endsWith('**') &&
      headingText.indexOf('**', 2) === headingText.length - 2
    ) {
      headingText = headingText.slice(2, -2).trim();
    }
    return headingText
      ? { kind: 'heading', text: `${'#'.repeat(level)} ${headingText}` }
      : null;
  }

  // List item block
  if (listMeta) {
    const indentLevel = typeof listRaw?.[2] === 'number' ? Math.max(0, listRaw[2]) : 0;
    const rawMarker = typeof listMeta['101'] === 'string' ? listMeta['101'].trim() : '';
    const listType = typeof listMeta['102'] === 'number' ? listMeta['102'] : undefined;
    const itemNum = typeof listMeta['103'] === 'number' ? listMeta['103'] : undefined;

    const isOrdered = listType === 2 || /^\d+[.)]$/.test(rawMarker);
    const prefix = isOrdered
      ? `${/^\d+\.$/.test(rawMarker) ? rawMarker : `${itemNum ?? 1}.`} `
      : '- ';

    const itemText = renderInlineRuns(runs).trim();
    return itemText
      ? {
          kind: 'list',
          text: `${prefix}${itemText}`,
          listIndentLevel: indentLevel,
          listOrdered: isOrdered,
        }
      : null;
  }

  // Multi-line fenced code block when all non-empty runs are code
  const nonEmptyRuns = runs.filter((r) => r.text.length > 0);
  if (
    nonEmptyRuns.length > 0 &&
    nonEmptyRuns.every((r) => r.code) &&
    plainJoined.includes('\n')
  ) {
    const codeBody = plainJoined.replace(/^\n+|\n+$/g, '');
    return { kind: 'code', text: `\`\`\`\n${codeBody}\n\`\`\`` };
  }

  const rendered = renderInlineRuns(runs).trim();
  return rendered ? { kind: 'paragraph', text: rendered } : null;
}

function renderCellBlocks(cellBlocks: unknown[]): string {
  const parts: string[] = [];
  for (const b of cellBlocks) {
    if (!Array.isArray(b)) continue;
    const rendered = renderParagraphAstBlock(b);
    if (rendered && rendered.text) {
      parts.push(rendered.text);
    }
  }
  return parts
    .join('<br>')
    .replace(/\r?\n/g, '<br>')
    .replace(/\|/g, '\\|')
    .trim();
}

function renderTableBlock(tableData: unknown[]): RenderedBlock | null {
  const rowsRaw = Array.isArray(tableData[2]) ? tableData[2] : null;
  if (!rowsRaw || rowsRaw.length === 0) return null;

  const colCountHint = typeof tableData[1] === 'number' ? tableData[1] : 0;
  const rows: string[][] = [];
  let maxCols = colCountHint;

  for (const rowNode of rowsRaw) {
    if (!Array.isArray(rowNode) || !Array.isArray(rowNode[2])) continue;
    const cellsRaw = rowNode[2];
    const rowCells: string[] = [];
    for (const cellNode of cellsRaw) {
      if (Array.isArray(cellNode) && Array.isArray(cellNode[2])) {
        rowCells.push(renderCellBlocks(cellNode[2]));
      } else {
        rowCells.push('');
      }
    }
    maxCols = Math.max(maxCols, rowCells.length);
    rows.push(rowCells);
  }

  if (rows.length === 0 || maxCols === 0) return null;

  const normalizeRow = (cells: string[]): string => {
    const padded = Array.from({ length: maxCols }, (_, idx) => cells[idx] ?? '');
    return `| ${padded.join(' | ')} |`;
  };

  const lines: string[] = [];
  lines.push(normalizeRow(rows[0]));
  lines.push(`| ${Array.from({ length: maxCols }, () => '---').join(' | ')} |`);
  for (let i = 1; i < rows.length; i += 1) {
    lines.push(normalizeRow(rows[i]));
  }

  return { kind: 'table', text: lines.join('\n') };
}

function formatBlockForOutput(
  block: RenderedBlock,
  listStack: Array<{ level: number; ordered: boolean; indentSpaces: number }>,
): string {
  if (block.kind !== 'list') {
    listStack.length = 0;
    return block.text;
  }

  const level = block.listIndentLevel ?? 0;
  const ordered = Boolean(block.listOrdered);

  while (listStack.length > 0 && listStack[listStack.length - 1].level >= level) {
    listStack.pop();
  }

  let indentSpaces = 0;
  if (listStack.length > 0) {
    const parent = listStack[listStack.length - 1];
    const step = parent.ordered ? 4 : 2;
    indentSpaces = parent.indentSpaces + step + Math.max(0, level - parent.level - 1) * 2;
  } else if (level > 0) {
    indentSpaces = level * 2;
  }

  listStack.push({ level, ordered, indentSpaces });
  return `${' '.repeat(indentSpaces)}${block.text}`;
}

function joinRenderedBlocks(blocks: RenderedBlock[]): string {
  if (blocks.length === 0) return '';
  const listStack: Array<{ level: number; ordered: boolean; indentSpaces: number }> = [];
  let out = formatBlockForOutput(blocks[0], listStack);

  for (let i = 1; i < blocks.length; i += 1) {
    const prev = blocks[i - 1];
    const curr = blocks[i];
    const separator = prev.kind === 'list' && curr.kind === 'list' ? '\n' : '\n\n';
    out += separator + formatBlockForOutput(curr, listStack);
  }
  return out.replace(/\n{3,}/g, '\n\n').trim();
}

export function extractAstSample(payload: unknown, maxBlocks = 15): unknown {
  if (!Array.isArray(payload)) return null;
  const target = payload.length > 3 && payload[3] != null ? payload[3] : payload;
  const blocks = unwrapBlockContainer(target);
  const sliced = (blocks.length > 0 ? blocks : Array.isArray(target) ? target : [target]).slice(
    0,
    maxBlocks,
  );

  const sanitizeNode = (node: unknown, depth = 0): unknown => {
    if (depth > 10) return '[…]';
    if (typeof node === 'string') {
      return node.length > 24 ? `${node.slice(0, 24)}…` : node;
    }
    if (Array.isArray(node)) {
      return node.slice(0, 20).map((item) => sanitizeNode(item, depth + 1));
    }
    return node;
  };

  return sliced.map((block) => sanitizeNode(block, 0));
}

export function parseSourceFullText(payload: unknown): {
  title?: string;
  content: string;
  isMarkdown?: boolean;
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

  const renderedBlocks: RenderedBlock[] = [];
  let hasAstBlocks = false;

  const extractBlocksFromList = (list: unknown[]): void => {
    for (const blockNode of list) {
      if (!Array.isArray(blockNode)) continue;

      // Table block: [start, end, null, null, [rowCount, colCount, rows]]
      if (blockNode[2] == null && Array.isArray(blockNode[4])) {
        const table = renderTableBlock(blockNode[4]);
        if (table) {
          hasAstBlocks = true;
          renderedBlocks.push(table);
          continue;
        }
      }

      // Structured paragraph / heading / list AST block
      if (Array.isArray(blockNode[2]) && Array.isArray(blockNode[2][0])) {
        const firstInner = blockNode[2][0][0];
        if (isAstRunTuple(firstInner)) {
          hasAstBlocks = true;
          const rendered = renderParagraphAstBlock(blockNode);
          if (rendered) {
            if (title && rendered.text === title && renderedBlocks.length === 0) {
              continue;
            }
            renderedBlocks.push(rendered);
          }
          continue;
        }
      }

      // Legacy / plain-text fallback block
      const inlineParts: string[] = [];
      collectInlineStrings(blockNode, inlineParts, 0);
      const joined = normalizeBlockText(inlineParts.join(''));
      if (joined) {
        if (title && joined === title && renderedBlocks.length === 0) {
          continue;
        }
        renderedBlocks.push({ kind: 'paragraph', text: joined });
      }
    }
  };

  // Standard hizoJc puts parsed text blocks at payload[3]
  if (payload.length > 3 && payload[3] != null) {
    const topBlocks = unwrapBlockContainer(payload[3]);
    if (topBlocks.length > 0) {
      extractBlocksFromList(topBlocks);
    } else {
      const inlineParts: string[] = [];
      collectInlineStrings(payload[3], inlineParts, 0);
      const joined = normalizeBlockText(inlineParts.join(''));
      if (joined) renderedBlocks.push({ kind: 'paragraph', text: joined });
    }
  }

  // Fallback: scan remaining payload skipping header metadata [0..2]
  if (renderedBlocks.length === 0) {
    const startIdx = payload.length > 3 ? 3 : 0;
    for (let i = startIdx; i < payload.length; i += 1) {
      const item = payload[i];
      if (Array.isArray(item)) {
        extractBlocksFromList(unwrapBlockContainer(item));
      } else if (typeof item === 'string' && !isSkippableMetaString(item)) {
        const normalized = normalizeBlockText(item);
        if (normalized) renderedBlocks.push({ kind: 'paragraph', text: normalized });
      }
    }
  }
  if (renderedBlocks.length === 0) {
    const inlineParts: string[] = [];
    collectInlineStrings(payload, inlineParts, 0);
    const joined = normalizeBlockText(inlineParts.join(''));
    if (joined && (!title || joined !== title)) {
      renderedBlocks.push({ kind: 'paragraph', text: joined });
    }
  }

  return {
    title,
    content: joinRenderedBlocks(renderedBlocks),
    isMarkdown: hasAstBlocks,
  };
}
