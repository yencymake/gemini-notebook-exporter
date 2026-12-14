import {
  buildBatchExecuteBody,
  buildBatchExecuteUrl,
  extractAstSample,
  extractNotebookIdFromUrl,
  parseBatchExecuteResponse,
  parseNotesList,
  parseNotebookSources,
  parseSourceFullText,
} from '../core/batchexecute';
import type {
  BridgeContextInfo,
  BridgeRequest,
  BridgeResponse,
  NoteRecord,
  NotebookIndex,
  SourceMeta,
} from '../shared/types';

interface WizGlobalData {
  SNlM0e?: string;
  cfb2h?: string;
  FdrFJe?: string;
}

declare global {
  interface Window {
    WIZ_global_data?: WizGlobalData;
    __GNE_BRIDGE_INSTALLED__?: boolean;
  }
}

interface CachedNotebookData {
  notebookTitle: string;
  sources: SourceMeta[];
  notes: NoteRecord[];
  updatedAt: number;
}

const RPC_GET_NOTEBOOK = 'rLM1Ne';
const RPC_GET_NOTES = 'cFji9';
const RPC_GET_SOURCE = 'hizoJc';

function installMainBridge(): void {
  if (window.__GNE_BRIDGE_INSTALLED__) {
    return;
  }
  window.__GNE_BRIDGE_INSTALLED__ = true;

  const originalFetch = window.fetch.bind(window);
  const cacheByNotebook = new Map<string, CachedNotebookData>();
  const sourceContentCache = new Map<
    string,
    { title?: string; content: string; isMarkdown?: boolean }
  >();
  let lastSourceAstSample: unknown = null;

  function getOrCreateCache(notebookId: string): CachedNotebookData {
    let entry = cacheByNotebook.get(notebookId);
    if (!entry) {
      entry = {
        notebookTitle: 'Gemini Notebook',
        sources: [],
        notes: [],
        updatedAt: Date.now(),
      };
      cacheByNotebook.set(notebookId, entry);
    }
    return entry;
  }

  function ingestBatchResponseText(rawText: string, requestUrl: string): void {
    try {
      const frames = parseBatchExecuteResponse(rawText);
      if (frames.length === 0) return;

      const notebookId =
        extractNotebookIdFromUrl(requestUrl) ??
        extractNotebookIdFromUrl(window.location.href) ??
        'default';

      for (const frame of frames) {
        if (frame.rpcId === RPC_GET_NOTEBOOK) {
          const parsed = parseNotebookSources(frame.data);
          if (parsed.sources.length > 0 || parsed.notebookTitle !== 'Gemini Notebook') {
            const entry = getOrCreateCache(notebookId);
            if (parsed.notebookTitle) entry.notebookTitle = parsed.notebookTitle;
            if (parsed.sources.length > 0) entry.sources = parsed.sources;
            entry.updatedAt = Date.now();
          }
        } else if (frame.rpcId === RPC_GET_NOTES) {
          const notes = parseNotesList(frame.data);
          if (notes.length > 0) {
            const entry = getOrCreateCache(notebookId);
            entry.notes = notes;
            entry.updatedAt = Date.now();
          }
        } else if (frame.rpcId === RPC_GET_SOURCE) {
          lastSourceAstSample = extractAstSample(frame.data);
          const parsed = parseSourceFullText(frame.data);
          if (parsed.content) {
            // Best effort key if sourceId appears in payload[0][0]
            const rawArr = Array.isArray(frame.data) ? frame.data : null;
            const srcId =
              rawArr && Array.isArray(rawArr[0]) && typeof rawArr[0][0] === 'string'
                ? rawArr[0][0]
                : null;
            if (srcId) {
              sourceContentCache.set(srcId, parsed);
            }
          }
        }
      }
    } catch {
      // Never throw from passive observer
    }
  }

  // Non-invasive passive fetch wrapper: always passes request & response through untouched
  window.fetch = async function patchedFetch(
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> {
    const response = await originalFetch(input, init);
    try {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;

      if (url.includes('batchexecute') && response.ok) {
        const cloned = response.clone();
        void cloned
          .text()
          .then((text) => ingestBatchResponseText(text, url))
          .catch(() => {});
      }
    } catch {
      // Ignore any inspection error
    }
    return response;
  };

  function getWizTokens(): { at?: string; bl?: string; fSid?: string } {
    const wiz = window.WIZ_global_data;
    return {
      at: typeof wiz?.SNlM0e === 'string' ? wiz.SNlM0e : undefined,
      bl: typeof wiz?.cfb2h === 'string' ? wiz.cfb2h : undefined,
      fSid: typeof wiz?.FdrFJe === 'string' ? wiz.FdrFJe : undefined,
    };
  }

  async function callBatchRpc(
    rpcId: string,
    params: unknown,
    notebookId: string | null,
  ): Promise<unknown> {
    const { at, bl, fSid } = getWizTokens();
    if (!at) {
      throw new Error('Missing CSRF token (SNlM0e)');
    }
    const url = buildBatchExecuteUrl(window.location.origin, rpcId, notebookId, bl, fSid);
    const body = buildBatchExecuteBody(rpcId, params, at);

    const res = await originalFetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8',
      },
      body,
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} calling ${rpcId}`);
    }
    const text = await res.text();
    const frames = parseBatchExecuteResponse(text);
    const matched = frames.find((f) => f.rpcId === rpcId) ?? frames[0];
    return matched?.data ?? null;
  }

  async function handleFetchNotebookIndex(requestedId?: string): Promise<NotebookIndex> {
    const notebookId = requestedId || extractNotebookIdFromUrl(window.location.href) || 'default';
    const cached = cacheByNotebook.get(notebookId);
    if (cached && (cached.sources.length > 0 || cached.notes.length > 0)) {
      return {
        notebookId,
        notebookTitle: cached.notebookTitle,
        sources: cached.sources,
        notes: cached.notes,
      };
    }

    const entry = getOrCreateCache(notebookId);
    if (notebookId !== 'default') {
      try {
        const nbPayload = await callBatchRpc(
          RPC_GET_NOTEBOOK,
          [notebookId, null, null, null, 0],
          notebookId,
        );
        const parsedNb = parseNotebookSources(nbPayload);
        if (parsedNb.notebookTitle) entry.notebookTitle = parsedNb.notebookTitle;
        if (parsedNb.sources.length > 0) entry.sources = parsedNb.sources;
      } catch {
        // Continue to try notes
      }

      try {
        const notesPayload = await callBatchRpc(RPC_GET_NOTES, [notebookId], notebookId);
        const notes = parseNotesList(notesPayload);
        if (notes.length > 0) entry.notes = notes;
      } catch {
        // Ignore optional notes failure
      }
      entry.updatedAt = Date.now();
    }

    return {
      notebookId,
      notebookTitle: entry.notebookTitle,
      sources: entry.sources,
      notes: entry.notes,
    };
  }

  async function handleFetchSourceContent(
    sourceId: string,
    notebookId?: string,
  ): Promise<{ title?: string; content: string; isMarkdown?: boolean }> {
    const cached = sourceContentCache.get(sourceId);
    if (cached && cached.content) {
      return cached;
    }

    const nbId = notebookId || extractNotebookIdFromUrl(window.location.href);
    const payload = await callBatchRpc(RPC_GET_SOURCE, [[sourceId], [2], [2]], nbId);
    lastSourceAstSample = extractAstSample(payload);
    const parsed = parseSourceFullText(payload);
    if (parsed.content) {
      sourceContentCache.set(sourceId, parsed);
    }
    return parsed;
  }

  function getContextInfo(): BridgeContextInfo {
    const notebookId = extractNotebookIdFromUrl(window.location.href);
    const tokens = getWizTokens();
    const cached = (notebookId ? cacheByNotebook.get(notebookId) : undefined) ?? cacheByNotebook.get('default');

    return {
      notebookId,
      hasAtToken: Boolean(tokens.at),
      hasBlToken: Boolean(tokens.bl),
      hasFSid: Boolean(tokens.fSid),
      cachedSourcesCount: cached?.sources.length ?? 0,
      cachedNotesCount: cached?.notes.length ?? 0,
      notebookTitle: cached?.notebookTitle ?? 'Gemini Notebook',
      cachedSourcesPreview: (cached?.sources ?? []).slice(0, 10).map((s) => ({
        title: s.title,
        sourceType: s.sourceType,
      })),
      lastSourceAstSample,
    };
  }

  function reply(response: BridgeResponse): void {
    window.postMessage(response, window.location.origin);
  }

  window.addEventListener('message', (event: MessageEvent) => {
    if (event.source !== window) return;
    const msg = event.data as BridgeRequest | undefined;
    if (!msg || msg.namespace !== 'GNE_BRIDGE' || msg.direction !== 'TO_MAIN') {
      return;
    }

    const { requestId, action, payload } = msg;

    void (async () => {
      try {
        if (action === 'GET_CONTEXT') {
          reply({
            namespace: 'GNE_BRIDGE',
            direction: 'TO_ISOLATED',
            requestId,
            ok: true,
            data: getContextInfo(),
          });
          return;
        }
        if (action === 'FETCH_NOTEBOOK_INDEX') {
          const data = await handleFetchNotebookIndex(payload?.notebookId);
          reply({
            namespace: 'GNE_BRIDGE',
            direction: 'TO_ISOLATED',
            requestId,
            ok: true,
            data,
          });
          return;
        }
        if (action === 'FETCH_SOURCE_CONTENT') {
          if (!payload?.sourceId) {
            throw new Error('Missing sourceId');
          }
          const data = await handleFetchSourceContent(payload.sourceId, payload.notebookId);
          reply({
            namespace: 'GNE_BRIDGE',
            direction: 'TO_ISOLATED',
            requestId,
            ok: true,
            data,
          });
          return;
        }
        throw new Error(`Unknown bridge action: ${String(action)}`);
      } catch (err) {
        reply({
          namespace: 'GNE_BRIDGE',
          direction: 'TO_ISOLATED',
          requestId,
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    })();
  });
}

installMainBridge();
