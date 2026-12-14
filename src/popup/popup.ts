import { loadSettings, saveSettings } from '../shared/storage';
import type { DiagnosticSnapshot, ExportSettings, ExtractMode, PopupMessage } from '../shared/types';

const packAsZipEl = document.getElementById('packAsZip') as HTMLInputElement;
const includeFrontmatterEl = document.getElementById('includeFrontmatter') as HTMLInputElement;
const extractModeEl = document.getElementById('extractMode') as HTMLSelectElement;
const copyDiagnosticsBtn = document.getElementById('copyDiagnosticsBtn') as HTMLButtonElement;
const statusMsgEl = document.getElementById('statusMsg') as HTMLParagraphElement;

function setStatus(text: string): void {
  statusMsgEl.textContent = text;
}

async function getActiveTabId(): Promise<number | null> {
  if (typeof chrome === 'undefined' || !chrome.tabs?.query) return null;
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0]?.id ?? null;
}

async function notifyActiveTab(message: PopupMessage): Promise<unknown> {
  const tabId = await getActiveTabId();
  if (tabId == null) {
    throw new Error('未找到活动标签页');
  }
  return chrome.tabs.sendMessage(tabId, message);
}

async function syncSettingsChange(partial: Partial<ExportSettings>): Promise<void> {
  const updated = await saveSettings(partial);
  setStatus('设置已保存');
  try {
    await notifyActiveTab({ type: 'GNE_SETTINGS_UPDATED', settings: updated });
  } catch {
    // Active tab may not be a Gemini Notebook page; storage sync already succeeded
  }
}

async function checkDiagnosticsAvailability(): Promise<void> {
  try {
    const res = (await notifyActiveTab({ type: 'GNE_GET_DIAGNOSTICS' })) as
      | { ok?: boolean; diagnostics?: DiagnosticSnapshot }
      | undefined;
    if (res?.ok && res.diagnostics) {
      copyDiagnosticsBtn.disabled = false;
      const d = res.diagnostics;
      setStatus(
        d.selectAllFound
          ? `已连接当前页（已勾选 ${d.checkedCount} 项）`
          : '已连接当前页（暂未检测到全选栏）',
      );
      return;
    }
  } catch {
    // Not on Gemini Notebook tab or page needs refresh
  }
  copyDiagnosticsBtn.disabled = true;
  setStatus('打开 notebook.google.com 后可获取诊断信息');
}

async function init(): Promise<void> {
  const settings = await loadSettings();
  packAsZipEl.checked = settings.packAsZip;
  includeFrontmatterEl.checked = settings.includeFrontmatter;
  extractModeEl.value = settings.extractMode;

  packAsZipEl.addEventListener('change', () => {
    void syncSettingsChange({ packAsZip: packAsZipEl.checked });
  });

  includeFrontmatterEl.addEventListener('change', () => {
    void syncSettingsChange({ includeFrontmatter: includeFrontmatterEl.checked });
  });

  extractModeEl.addEventListener('change', () => {
    void syncSettingsChange({ extractMode: extractModeEl.value as ExtractMode });
  });

  copyDiagnosticsBtn.addEventListener('click', () => {
    void (async () => {
      try {
        const res = (await notifyActiveTab({ type: 'GNE_GET_DIAGNOSTICS' })) as {
          ok?: boolean;
          diagnostics?: DiagnosticSnapshot;
        };
        if (!res?.ok || !res.diagnostics) {
          setStatus('未获取到诊断数据');
          return;
        }
        await navigator.clipboard.writeText(JSON.stringify(res.diagnostics, null, 2));
        setStatus('诊断信息已复制到剪贴板');
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setStatus(`复制失败：${msg}`);
      }
    })();
  });

  await checkDiagnosticsAvailability();
}

void init();
