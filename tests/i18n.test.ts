/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { FALLBACK_MESSAGES, t } from '../src/shared/i18n';

type LocaleMap = Record<string, { message?: unknown }>;

const EXPECTED_LOCALES = [
  'ar',
  'de',
  'en',
  'es',
  'fr',
  'hi',
  'id',
  'it',
  'ja',
  'ko',
  'pt_BR',
  'ru',
  'th',
  'tr',
  'vi',
  'zh_CN',
  'zh_TW',
];

const localeModules = import.meta.glob('../public/_locales/*/messages.json', {
  eager: true,
});

describe('chrome i18n locales and fallback helper', () => {
  it('provides complete, valid messages.json files for all 17 supported locales', () => {
    const entriesByLocale = new Map<string, LocaleMap>();

    for (const [filePath, rawMod] of Object.entries(localeModules)) {
      const match = filePath.match(/\/_locales\/([^/]+)\/messages\.json$/);
      if (!match) continue;
      const mod = rawMod as { default?: LocaleMap } & LocaleMap;
      entriesByLocale.set(match[1], mod.default ?? mod);
    }

    expect(Array.from(entriesByLocale.keys()).sort()).toEqual(EXPECTED_LOCALES);

    const expectedKeys = Object.keys(FALLBACK_MESSAGES).sort();
    const enJson = entriesByLocale.get('en')!;
    expect(Object.keys(enJson).sort()).toEqual(expectedKeys);

    for (const locale of EXPECTED_LOCALES) {
      const parsed = entriesByLocale.get(locale)!;
      expect(Object.keys(parsed).sort()).toEqual(expectedKeys);
      expect(
        (parsed.extName?.message as string).length,
        `${locale}.extName must fit Chrome Web Store 45-char limit`,
      ).toBeLessThanOrEqual(45);
      expect(
        (parsed.extDescription?.message as string).length,
        `${locale}.extDescription must fit Chrome Web Store 132-char limit`,
      ).toBeLessThanOrEqual(132);
      for (const key of expectedKeys) {
        const msg = parsed[key]?.message;
        expect(typeof msg, `${locale}.${key} should be string`).toBe('string');
        expect((msg as string).trim().length, `${locale}.${key} should be non-empty`).toBeGreaterThan(
          0,
        );
      }
    }
  });

  it('substitutes $1 placeholders in fallback t() helper', () => {
    expect(t('nItems', '5')).toBe('5 items');
    expect(t('exportSelectedTooltip', '3 items')).toBe('Export selected sources (3 items) as Markdown');
    expect(t('exportFailedWithReason', 'network error')).toBe('Export failed: network error');
  });
});
