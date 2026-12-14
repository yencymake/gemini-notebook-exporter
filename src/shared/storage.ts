import { DEFAULT_EXPORT_SETTINGS, type ExportSettings } from './types';

const STORAGE_KEY = 'gne_export_settings';

function getStorageArea(): chrome.storage.StorageArea | null {
  if (typeof chrome === 'undefined' || !chrome.storage) {
    return null;
  }
  return chrome.storage.sync ?? chrome.storage.local ?? null;
}

export function normalizeSettings(raw: unknown): ExportSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_EXPORT_SETTINGS };
  }
  const obj = raw as Partial<ExportSettings>;
  const extractMode =
    obj.extractMode === 'rpc' || obj.extractMode === 'dom' || obj.extractMode === 'auto'
      ? obj.extractMode
      : DEFAULT_EXPORT_SETTINGS.extractMode;

  return {
    packAsZip: typeof obj.packAsZip === 'boolean' ? obj.packAsZip : DEFAULT_EXPORT_SETTINGS.packAsZip,
    includeFrontmatter:
      typeof obj.includeFrontmatter === 'boolean'
        ? obj.includeFrontmatter
        : DEFAULT_EXPORT_SETTINGS.includeFrontmatter,
    extractMode,
  };
}

export async function loadSettings(): Promise<ExportSettings> {
  const area = getStorageArea();
  if (!area) {
    return { ...DEFAULT_EXPORT_SETTINGS };
  }
  try {
    const result = await area.get(STORAGE_KEY);
    return normalizeSettings(result[STORAGE_KEY]);
  } catch {
    return { ...DEFAULT_EXPORT_SETTINGS };
  }
}

export async function saveSettings(partial: Partial<ExportSettings>): Promise<ExportSettings> {
  const current = await loadSettings();
  const next = normalizeSettings({ ...current, ...partial });
  const area = getStorageArea();
  if (area) {
    await area.set({ [STORAGE_KEY]: next });
  }
  return next;
}

export function onSettingsChanged(callback: (settings: ExportSettings) => void): () => void {
  if (typeof chrome === 'undefined' || !chrome.storage?.onChanged) {
    return () => {};
  }
  const listener = (
    changes: Record<string, chrome.storage.StorageChange>,
    areaName: string,
  ): void => {
    if ((areaName === 'sync' || areaName === 'local') && changes[STORAGE_KEY]) {
      callback(normalizeSettings(changes[STORAGE_KEY].newValue));
    }
  };
  chrome.storage.onChanged.addListener(listener);
  return () => {
    chrome.storage.onChanged.removeListener(listener);
  };
}
