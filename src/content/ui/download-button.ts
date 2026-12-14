import type { SelectAllAnchor } from '../dom-locator';

const BUTTON_ID = 'gne-download-btn';
const STYLE_ID = 'gne-injected-style';
const TOAST_ID = 'gne-toast';

const DOWNLOAD_ICON_SVG = `
<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
  <polyline points="7 10 12 15 17 10"/>
  <line x1="12" y1="15" x2="12" y2="3"/>
</svg>
`.trim();

const CANCEL_ICON_SVG = `
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
  <rect x="6" y="6" width="12" height="12" rx="2"/>
</svg>
`.trim();

export function ensureInjectedStyles(): void {
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    #${BUTTON_ID} {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      height: 28px;
      padding: 0 8px;
      margin-right: 6px;
      border: 1px solid rgba(128, 128, 128, 0.28);
      border-radius: 999px;
      background: transparent;
      color: inherit;
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      line-height: 1;
      cursor: pointer;
      vertical-align: middle;
      white-space: nowrap;
      flex-shrink: 0;
      transition: background-color 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
    }
    #${BUTTON_ID}:hover:not(:disabled) {
      background: rgba(128, 128, 128, 0.16);
      border-color: rgba(128, 128, 128, 0.48);
    }
    #${BUTTON_ID}:active:not(:disabled) {
      background: rgba(128, 128, 128, 0.24);
    }
    #${BUTTON_ID}:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    #${BUTTON_ID}[data-exporting="true"] {
      border-color: rgba(99, 102, 241, 0.65);
      background: rgba(99, 102, 241, 0.14);
    }
    #${BUTTON_ID} .gne-count {
      font-variant-numeric: tabular-nums;
      font-size: 11px;
      opacity: 0.9;
    }
    #${TOAST_ID} {
      position: fixed;
      left: 20px;
      bottom: 20px;
      z-index: 2147483647;
      max-width: 340px;
      padding: 9px 14px;
      border-radius: 10px;
      background: rgba(30, 31, 34, 0.94);
      color: #f3f4f6;
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 12.5px;
      line-height: 1.45;
      pointer-events: none;
      opacity: 0;
      transform: translateY(6px);
      transition: opacity 0.18s ease, transform 0.18s ease;
    }
    #${TOAST_ID}[data-visible="true"] {
      opacity: 1;
      transform: translateY(0);
    }
    #${TOAST_ID}[data-tone="error"] {
      background: rgba(127, 29, 29, 0.95);
      border-color: rgba(248, 113, 113, 0.35);
    }
  `;
  (document.head || document.documentElement).appendChild(style);
}

export class SourceDownloadButtonController {
  private button: HTMLButtonElement | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private isExporting = false;
  private checkedCount = 0;
  private selectAllChecked = false;
  private readonly onClickHandler: () => void;

  constructor(onClick: () => void) {
    this.onClickHandler = onClick;
  }

  public isMounted(): boolean {
    return Boolean(this.button && this.button.isConnected);
  }

  public mount(anchor: SelectAllAnchor): void {
    ensureInjectedStyles();

    if (!this.button) {
      const btn = document.createElement('button');
      btn.id = BUTTON_ID;
      btn.type = 'button';
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        this.onClickHandler();
      });
      this.button = btn;
    }

    // Re-insert only if not already placed right before referenceNode
    if (
      this.button.parentElement !== anchor.insertParent ||
      this.button.nextElementSibling !== anchor.referenceNode
    ) {
      anchor.insertParent.insertBefore(this.button, anchor.referenceNode);
    }

    this.render();
  }

  public unmount(): void {
    if (this.button && this.button.isConnected) {
      this.button.remove();
    }
  }

  public updateSelection(checkedCount: number, selectAllChecked: boolean): void {
    this.checkedCount = checkedCount;
    this.selectAllChecked = selectAllChecked;
    if (!this.isExporting) {
      this.render();
    }
  }

  public setExporting(exporting: boolean, done = 0, total = 0): void {
    this.isExporting = exporting;
    if (!this.button) return;

    if (exporting) {
      this.button.dataset.exporting = 'true';
      this.button.disabled = false;
      const progressText = total > 0 ? `${done}/${total}` : '...';
      this.button.innerHTML = `${CANCEL_ICON_SVG}<span class="gne-count">${progressText}</span>`;
      this.button.title = '导出中，点击可取消';
      this.button.setAttribute('aria-label', `导出中 ${progressText}，点击取消`);
    } else {
      delete this.button.dataset.exporting;
      this.render();
    }
  }

  public showToast(message: string, tone: 'info' | 'error' = 'info'): void {
    ensureInjectedStyles();
    let toast = document.getElementById(TOAST_ID);
    if (!toast) {
      toast = document.createElement('div');
      toast.id = TOAST_ID;
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.dataset.tone = tone;
    toast.dataset.visible = 'true';

    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      if (toast) {
        delete toast.dataset.visible;
      }
    }, 2600);
  }

  private render(): void {
    if (!this.button) return;
    const hasSelection = this.checkedCount > 0 || this.selectAllChecked;
    this.button.disabled = !hasSelection;

    const countLabel =
      this.checkedCount > 0
        ? `<span class="gne-count">${this.checkedCount}</span>`
        : '';

    this.button.innerHTML = `${DOWNLOAD_ICON_SVG}${countLabel}`;

    if (hasSelection) {
      const nText = this.checkedCount > 0 ? `${this.checkedCount} 项` : '全部';
      this.button.title = `导出已选来源（${nText}）为 Markdown`;
      this.button.setAttribute('aria-label', `导出已选来源（${nText}）`);
    } else {
      this.button.title = '请先勾选至少一个来源';
      this.button.setAttribute('aria-label', '导出 Markdown（请先勾选来源）');
    }
  }
}
