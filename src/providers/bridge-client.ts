import type {
  BridgeAction,
  BridgeContextInfo,
  BridgeRequest,
  BridgeResponse,
  NotebookIndex,
} from '../shared/types';

let seq = 0;

function nextRequestId(): string {
  seq += 1;
  return `gne_${Date.now()}_${seq}`;
}

export function sendBridgeRequest<T>(
  action: BridgeAction,
  payload?: BridgeRequest['payload'],
  timeoutMs = 15_000,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const requestId = nextRequestId();

    const timer = setTimeout(() => {
      window.removeEventListener('message', onMessage);
      reject(new Error(`Bridge timeout (${action})`));
    }, timeoutMs);

    const onMessage = (event: MessageEvent): void => {
      if (event.source !== window) return;
      const msg = event.data as BridgeResponse<T> | undefined;
      if (
        !msg ||
        msg.namespace !== 'GNE_BRIDGE' ||
        msg.direction !== 'TO_ISOLATED' ||
        msg.requestId !== requestId
      ) {
        return;
      }

      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      if (msg.ok) {
        resolve(msg.data as T);
      } else {
        reject(new Error(msg.error || `Bridge error (${action})`));
      }
    };

    window.addEventListener('message', onMessage);

    const req: BridgeRequest = {
      namespace: 'GNE_BRIDGE',
      direction: 'TO_MAIN',
      requestId,
      action,
      payload,
    };
    window.postMessage(req, window.location.origin);
  });
}

export function getBridgeContext(): Promise<BridgeContextInfo> {
  return sendBridgeRequest<BridgeContextInfo>('GET_CONTEXT', undefined, 3_000);
}

export function fetchNotebookIndex(notebookId?: string): Promise<NotebookIndex> {
  return sendBridgeRequest<NotebookIndex>('FETCH_NOTEBOOK_INDEX', { notebookId }, 15_000);
}

export function fetchSourceContent(
  sourceId: string,
  notebookId?: string,
): Promise<{ title?: string; content: string; isMarkdown?: boolean }> {
  return sendBridgeRequest<{ title?: string; content: string; isMarkdown?: boolean }>(
    'FETCH_SOURCE_CONTENT',
    { sourceId, notebookId },
    20_000,
  );
}
