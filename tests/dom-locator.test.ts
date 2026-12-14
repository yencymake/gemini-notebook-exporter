// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  extractCleanTitle,
  findSelectAllAnchor,
  getSelectionState,
} from '../src/content/dom-locator';
import { SourceDownloadButtonController } from '../src/content/ui/download-button';

function buildMockSourcesPanel(): HTMLElement {
  const panel = document.createElement('aside');
  panel.className = 'source-panel';
  panel.innerHTML = `
    <div class="toolbar-row">
      <div class="left-tools">
        <button type="button"><mat-icon>layers</mat-icon></button>
      </div>
      <span class="select-all-label">全选</span>
      <mat-checkbox class="mat-mdc-checkbox mat-mdc-checkbox-checked" aria-checked="true">
        <input type="checkbox" checked />
      </mat-checkbox>
    </div>
    <div class="sources-list">
      <div class="single-source-container">
        <mat-icon>auto_awesome</mat-icon>
        <span class="source-title">Gemini 的对话 (4 条)</span>
        <mat-icon>arrow_drop_down</mat-icon>
        <mat-checkbox class="mat-mdc-checkbox mat-mdc-checkbox-checked">
          <input type="checkbox" checked />
        </mat-checkbox>
      </div>
      <div class="single-source-container">
        <mat-icon>description</mat-icon>
        <span class="source-title">产品需求文档.pdf</span>
        <mat-checkbox class="mat-mdc-checkbox">
          <input type="checkbox" />
        </mat-checkbox>
      </div>
    </div>
  `;
  return panel;
}

describe('dom-locator and download button placement', () => {
  it('mounts download button directly to the left of 全选 and reads checked rows cleanly', () => {
    document.body.innerHTML = '';
    const panel = buildMockSourcesPanel();
    document.body.appendChild(panel);

    const anchor = findSelectAllAnchor(document);
    expect(anchor).not.toBeNull();
    expect(anchor?.referenceNode.textContent?.trim()).toBe('全选');

    const ctrl = new SourceDownloadButtonController(() => {});
    ctrl.mount(anchor!);
    const btn = document.getElementById('gne-download-btn') as HTMLButtonElement;
    expect(btn).not.toBeNull();
    expect(btn.nextElementSibling?.textContent?.trim()).toBe('全选');

    const selection = getSelectionState(document);
    expect(selection.hasSelectAll).toBe(true);
    expect(selection.selectAllChecked).toBe(true);
    expect(selection.totalRows).toBe(2);
    expect(selection.checkedItems).toHaveLength(1);
    expect(selection.checkedItems[0]).toMatchObject({
      title: 'Gemini 的对话',
      rawText: 'Gemini 的对话 (4 条)',
      isGroupHeader: true,
      groupCount: 4,
    });

    ctrl.updateSelection(selection.checkedItems.length, selection.selectAllChecked);
    expect(btn.disabled).toBe(false);
    expect(btn.textContent).toContain('1');
  });

  it('strips mat-icon ligatures when extracting row titles', () => {
    const row = document.createElement('div');
    row.innerHTML = `
      <mat-icon>picture_as_pdf</mat-icon>
      <span class="material-symbols-outlined">more_vert</span>
      <span>架构设计方案 v2</span>
    `;
    expect(extractCleanTitle(row)).toBe('架构设计方案 v2');
  });

  it('preserves source titles wrapped inside role="button" or <button> while stripping menu icon buttons', () => {
    document.body.innerHTML = `
      <aside class="source-panel">
        <div class="toolbar-row">
          <span>全选</span>
          <mat-checkbox><input type="checkbox" /></mat-checkbox>
        </div>
        <div class="single-source-container">
          <div role="button" tabindex="0">
            <mat-icon>article</mat-icon>
            <span>00_项目总纲与Antigravity开发交接卡_v3.4.md</span>
          </div>
          <button mat-icon-button aria-label="更多选项"><mat-icon>more_vert</mat-icon></button>
          <mat-checkbox class="mat-mdc-checkbox-checked"><input type="checkbox" checked /></mat-checkbox>
        </div>
        <div class="single-source-container">
          <button type="button" class="clickable-source-row">
            <mat-icon>description</mat-icon>
            <span>01_技术选型说明.md</span>
          </button>
          <mat-checkbox class="mat-mdc-checkbox-checked"><input type="checkbox" checked /></mat-checkbox>
        </div>
      </aside>
    `;

    const selection = getSelectionState(document);
    expect(selection.checkedItems).toHaveLength(2);
    expect(selection.checkedItems[0].title).toBe('00_项目总纲与Antigravity开发交接卡_v3.4.md');
    expect(selection.checkedItems[1].title).toBe('01_技术选型说明.md');
  });

  it('detects Select all anchors across multiple interface languages', () => {
    const labels = [
      'Select all sources',
      '全選',
      'すべて選択',
      '모두 선택',
      'Seleccionar todo',
      'Selecionar tudo',
      'Tout sélectionner',
      'Alle auswählen',
      'Chọn tất cả',
      'Pilih semua',
      'सभी चुनें',
      'Seleziona tutto',
      'Tümünü seç',
      'Выбрать все',
      'เลือกทั้งหมด',
      'تحديد الكل',
    ];

    for (const label of labels) {
      document.body.innerHTML = `
        <aside class="source-panel">
          <div class="toolbar-row">
            <span>${label}</span>
            <mat-checkbox><input type="checkbox" /></mat-checkbox>
          </div>
        </aside>
      `;
      const anchor = findSelectAllAnchor(document);
      expect(anchor, `Expected anchor for "${label}"`).not.toBeNull();
      expect(anchor?.referenceNode.textContent?.trim()).toBe(label);
    }
  });

  it('falls back to structural anchor above source list for unlisted languages', () => {
    for (const unknownLabel of ['Zaznacz wszystko', 'Velja allt']) {
      document.body.innerHTML = `
        <aside class="source-panel">
          <div class="toolbar-row">
            <button type="button"><mat-icon>layers</mat-icon></button>
            <span>${unknownLabel}</span>
            <mat-checkbox class="mat-mdc-checkbox-checked"><input type="checkbox" checked /></mat-checkbox>
          </div>
          <div class="sources-list">
            <div class="single-source-container">
              <span>Document A</span>
              <mat-checkbox><input type="checkbox" /></mat-checkbox>
            </div>
          </div>
        </aside>
      `;
      const anchor = findSelectAllAnchor(document);
      expect(anchor).not.toBeNull();
      expect(anchor?.selectorMatched).toBe('structural:above-source-list');
      expect(anchor?.referenceNode.textContent?.trim()).toBe(unknownLabel);

      const ctrl = new SourceDownloadButtonController(() => {});
      ctrl.mount(anchor!);
      const btn = document.getElementById('gne-download-btn') as HTMLButtonElement;
      expect(btn.nextElementSibling?.textContent?.trim()).toBe(unknownLabel);

      const state = getSelectionState(document);
      expect(state.hasSelectAll).toBe(true);
      expect(state.selectAllChecked).toBe(true);
    }
  });

  describe('button feedback state machine', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('preserves exporting state across mount() and updateSelection() calls', () => {
      document.body.innerHTML = '';
      const panel = buildMockSourcesPanel();
      document.body.appendChild(panel);

      const anchor = findSelectAllAnchor(document)!;
      const ctrl = new SourceDownloadButtonController(() => {});
      ctrl.mount(anchor);
      ctrl.updateSelection(3, false);

      ctrl.setExporting(true, 0, 0);
      const btn = document.getElementById('gne-download-btn') as HTMLButtonElement;
      expect(btn.dataset.state).toBe('exporting');
      expect(btn.textContent?.trim()).toBe('');

      ctrl.setExporting(true, 1, 3);
      expect(btn.dataset.state).toBe('exporting');
      expect(btn.textContent?.trim()).toBe('1/3');
      expect(btn.style.getPropertyValue('--gne-progress')).toBe('33%');

      // Simulate MutationObserver sync calling mount() and updateSelection() while exporting
      ctrl.mount(anchor);
      ctrl.updateSelection(3, false);
      expect(ctrl.getState()).toBe('exporting');
      expect(btn.dataset.state).toBe('exporting');
      expect(btn.textContent?.trim()).toBe('1/3');
    });

    it('transitions through success and error icon-only feedback states and auto-resets to idle', () => {
      vi.useFakeTimers();
      document.body.innerHTML = '';
      const panel = buildMockSourcesPanel();
      document.body.appendChild(panel);

      const anchor = findSelectAllAnchor(document)!;
      const ctrl = new SourceDownloadButtonController(() => {});
      ctrl.mount(anchor);
      ctrl.updateSelection(2, false);

      ctrl.setSuccess(1500);
      const btn = document.getElementById('gne-download-btn') as HTMLButtonElement;
      expect(ctrl.getState()).toBe('success');
      expect(btn.dataset.state).toBe('success');
      expect(btn.textContent?.trim()).toBe('');

      // mount() / updateSelection() during success should not overwrite the feedback
      ctrl.mount(anchor);
      ctrl.updateSelection(2, false);
      expect(btn.dataset.state).toBe('success');

      vi.advanceTimersByTime(1500);
      expect(ctrl.getState()).toBe('idle');
      expect(btn.dataset.state).toBe('idle');
      expect(btn.textContent).toContain('2');

      ctrl.setError(2000);
      expect(ctrl.getState()).toBe('error');
      expect(btn.dataset.state).toBe('error');
      expect(btn.textContent?.trim()).toBe('');

      vi.advanceTimersByTime(2000);
      expect(ctrl.getState()).toBe('idle');
      expect(btn.dataset.state).toBe('idle');

      ctrl.showToast('导出失败：网络错误', 'error');
      const toast = document.getElementById('gne-toast') as HTMLElement;
      expect(toast.dataset.visible).toBe('true');
      expect(toast.dataset.tone).toBe('error');
      expect(toast.textContent).toContain('导出失败：网络错误');
    });
  });
});
