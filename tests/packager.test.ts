import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import {
  buildZipFilename,
  createZipBlob,
  deduplicateFilename,
  sanitizeFilename,
} from '../src/core/packager';

describe('packager utilities', () => {
  it('sanitizes illegal characters, reserved Windows names, and long Chinese titles', () => {
    expect(sanitizeFilename('A/B:C*D?E"F<G>H|I')).toBe('A_B_C_D_E_F_G_H_I');
    expect(sanitizeFilename('CON')).toBe('_CON');
    expect(sanitizeFilename('   ...  ')).toBe('untitled');

    const longChinese = '这是一段非常长的中文来源标题'.repeat(10);
    const sanitized = sanitizeFilename(longChinese, 40);
    expect(sanitized.length).toBeLessThanOrEqual(40);
  });

  it('deduplicates colliding filenames case-insensitively and avoids double .md.md suffixes', () => {
    const used = new Set<string>();
    expect(deduplicateFilename('Notes', '.md', used)).toBe('Notes.md');
    expect(deduplicateFilename('notes', '.md', used)).toBe('notes (1).md');
    expect(deduplicateFilename('Notes', '.md', used)).toBe('Notes (2).md');
    expect(deduplicateFilename('00_项目总纲.md', '.md', used)).toBe('00_项目总纲.md');
    expect(deduplicateFilename('spec.MARKDOWN', '.md', used)).toBe('spec.md');
    expect(deduplicateFilename('00_项目总纲.md', '.md', used)).toBe('00_项目总纲 (1).md');
  });

  it('builds dated ZIP filename and creates readable ZIP archive', async () => {
    const zipName = buildZipFilename('Gemini/研究:笔记', new Date('2026-12-14T00:00:00Z'));
    expect(zipName).toBe('Gemini_研究_笔记_20261214.zip');

    const blob = await createZipBlob([
      { filenameBase: '来源A', content: '# 来源A\n\n内容1\n' },
      { filenameBase: '来源A', content: '# 来源A\n\n内容2\n' },
    ]);

    const buf = await blob.arrayBuffer();
    const loaded = await JSZip.loadAsync(buf);
    const filenames = Object.keys(loaded.files).sort();
    expect(filenames).toEqual(['来源A (1).md', '来源A.md']);
    expect(await loaded.file('来源A.md')?.async('string')).toContain('内容1');
    expect(await loaded.file('来源A (1).md')?.async('string')).toContain('内容2');
  });
});
