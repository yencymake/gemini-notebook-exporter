export const FALLBACK_MESSAGES = {
  extName: 'Gemini Notebook Exporter',
  extDescription:
    'Export selected sources from the Gemini Notebook left sidebar to Markdown or ZIP.',
  packAsZipTitle: 'Pack multiple files as ZIP',
  packAsZipDesc: 'Single file downloads .md; multiple pack into .zip',
  exportingTooltip: 'Exporting, click to cancel',
  exportingAria: 'Exporting $1, click to cancel',
  exportingLabel: 'Exporting',
  exportedLabel: 'Exported',
  exportFailedLabel: 'Export failed',
  exportSelectedTooltip: 'Export selected sources ($1) as Markdown',
  exportSelectedAria: 'Export selected sources ($1)',
  allSources: 'all',
  oneItem: '1 item',
  nItems: '$1 items',
  selectAtLeastOne: 'Please select at least one source first',
  exportDisabledAria: 'Export Markdown (select sources first)',
  exportCanceled: 'Export canceled',
  exportFailedWithReason: 'Export failed: $1',
  noExtractableContent:
    'No exportable text found (source may be unsupported media or page layout changed)',
} as const;

export type I18nKey = keyof typeof FALLBACK_MESSAGES;

function applySubstitutions(template: string, substitutions?: string | string[]): string {
  if (!substitutions) return template;
  const list = Array.isArray(substitutions) ? substitutions : [substitutions];
  return template.replace(/\$(\d+)/g, (_match, idxStr: string) => {
    const idx = Number(idxStr) - 1;
    return idx >= 0 && idx < list.length ? list[idx] : '';
  });
}

export function t(key: I18nKey, substitutions?: string | string[]): string {
  if (typeof chrome !== 'undefined' && chrome.i18n?.getMessage) {
    try {
      const msg = chrome.i18n.getMessage(key, substitutions);
      if (msg) return msg;
    } catch {
      // Fallback below
    }
  }
  return applySubstitutions(FALLBACK_MESSAGES[key], substitutions);
}

const RTL_LANG_RE = /^(ar|he|fa|ur)(?:$|[-_])/i;

export function applyDomI18n(root: ParentNode = document): void {
  if (typeof chrome !== 'undefined' && chrome.i18n?.getUILanguage && typeof document !== 'undefined') {
    try {
      const lang = chrome.i18n.getUILanguage();
      if (lang) {
        document.documentElement.lang = lang;
        document.documentElement.dir = RTL_LANG_RE.test(lang) ? 'rtl' : 'ltr';
      }
    } catch {
      // Ignore
    }
  }

  const elements = root.querySelectorAll<HTMLElement>('[data-i18n]');
  for (const el of elements) {
    const key = el.dataset.i18n as I18nKey | undefined;
    if (!key || !(key in FALLBACK_MESSAGES)) continue;
    el.textContent = t(key);
  }
}
