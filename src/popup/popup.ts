import { applyDomI18n } from '../shared/i18n';
import { loadSettings, saveSettings } from '../shared/storage';
import type { ExportSettings, PopupMessage } from '../shared/types';

const packAsZipEl = document.getElementById('packAsZip') as HTMLInputElement;

async function notifyActiveTab(message: PopupMessage): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.tabs?.query) return;
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tabId = tabs[0]?.id;
  if (tabId == null) return;
  await chrome.tabs.sendMessage(tabId, message);
}

async function syncSettingsChange(partial: Partial<ExportSettings>): Promise<void> {
  const updated = await saveSettings(partial);
  try {
    await notifyActiveTab({ type: 'GNE_SETTINGS_UPDATED', settings: updated });
  } catch {
    // Active tab may not be a Gemini Notebook page
  }
}

async function init(): Promise<void> {
  applyDomI18n(document);
  const settings = await loadSettings();
  packAsZipEl.checked = settings.packAsZip;

  packAsZipEl.addEventListener('change', () => {
    void syncSettingsChange({ packAsZip: packAsZipEl.checked });
  });
}

void init();
