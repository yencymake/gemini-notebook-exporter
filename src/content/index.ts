import { runExport } from '../providers/export-coordinator';
import { getBridgeContext } from '../providers/bridge-client';
import { loadSettings, onSettingsChanged } from '../shared/storage';
import type { ExportSettings, PopupMessage } from '../shared/types';
import {
  collectDiagnostics,
  findSelectAllAnchor,
  getSelectionState,
} from './dom-locator';
import { SourceDownloadButtonController } from './ui/download-button';

let currentSettings: ExportSettings | null = null;
let activeAbortController: AbortController | null = null;

const buttonCtrl = new SourceDownloadButtonController(() => {
  void handleDownloadClick();
});

async function handleDownloadClick(): Promise<void> {
  buttonCtrl.triggerClickPulse();

  if (activeAbortController) {
    activeAbortController.abort();
    return;
  }

  const selection = getSelectionState(document);
  if (selection.checkedItems.length === 0 && !selection.selectAllChecked) {
    buttonCtrl.setError('未勾选');
    buttonCtrl.showToast('请先勾选至少一个来源', 'error');
    return;
  }

  const settings = currentSettings ?? (await loadSettings());
  currentSettings = settings;

  const controller = new AbortController();
  activeAbortController = controller;
  buttonCtrl.setExporting(true, 0, selection.checkedItems.length);

  try {
    const result = await runExport(
      selection,
      settings,
      (done, total) => {
        buttonCtrl.setExporting(true, done, total);
      },
      controller.signal,
    );

    const summary = result.packedAsZip
      ? `已打包导出 ${result.exportedCount} 篇文档：${result.filename}`
      : result.exportedCount === 1
        ? `已导出：${result.filename}`
        : `已分别导出 ${result.exportedCount} 篇 Markdown`;

    buttonCtrl.setSuccess(result.exportedCount > 1 ? `已导出 ${result.exportedCount}` : '已导出');
    buttonCtrl.showToast(summary, 'success');
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      buttonCtrl.setExporting(false);
      buttonCtrl.showToast('已取消导出', 'info');
    } else {
      const msg = err instanceof Error ? err.message : String(err);
      buttonCtrl.setError('失败');
      buttonCtrl.showToast(`导出失败：${msg}`, 'error');
    }
  } finally {
    activeAbortController = null;
    if (buttonCtrl.getState() === 'exporting') {
      buttonCtrl.setExporting(false);
    }
    syncUiWithDom();
  }
}

function syncUiWithDom(): void {
  const anchor = findSelectAllAnchor(document);
  if (!anchor) {
    buttonCtrl.unmount();
    return;
  }

  buttonCtrl.mount(anchor);
  const selection = getSelectionState(document);
  buttonCtrl.updateSelection(selection.checkedItems.length, selection.selectAllChecked);
}

function isOwnUiNode(target: Node): boolean {
  const el = target instanceof Element ? target : target.parentElement;
  if (!el) return false;
  return Boolean(el.closest('#gne-download-btn, #gne-toast'));
}

function bootstrap(): void {
  void loadSettings().then((s) => {
    currentSettings = s;
  });

  onSettingsChanged((next) => {
    currentSettings = next;
  });

  let scheduled = false;
  const scheduleSync = (): void => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      syncUiWithDom();
    });
  };

  syncUiWithDom();

  const observer = new MutationObserver((mutations) => {
    const hasExternalMutation = mutations.some((m) => !isOwnUiNode(m.target));
    if (hasExternalMutation) {
      scheduleSync();
    }
  });

  if (document.body) {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-checked', 'class'],
    });
  }

  window.addEventListener('popstate', scheduleSync);
  window.addEventListener('hashchange', scheduleSync);

  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener(
      (message: PopupMessage, _sender, sendResponse) => {
        if (message?.type === 'GNE_SETTINGS_UPDATED') {
          currentSettings = message.settings;
          sendResponse({ ok: true });
          return false;
        }
        if (message?.type === 'GNE_GET_DIAGNOSTICS') {
          void (async () => {
            let bridge = null;
            try {
              bridge = await getBridgeContext();
            } catch {
              bridge = null;
            }
            const snapshot = collectDiagnostics(document, bridge, buttonCtrl.isMounted());
            sendResponse({ ok: true, diagnostics: snapshot });
          })();
          return true;
        }
        return false;
      },
    );
  }
}

bootstrap();
