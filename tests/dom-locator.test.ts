// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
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
});
