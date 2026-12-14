import type { SelectAllAnchor } from '../dom-locator';

const BUTTON_ID = 'gne-download-btn';
const STYLE_ID = 'gne-injected-style';
const TOAST_ID = 'gne-toast';

export type ButtonState = 'idle' | 'exporting' | 'success' | 'error';
export type ToastTone = 'success' | 'info' | 'error';

const DOWNLOAD_ICON_SVG = `
<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
  <polyline points="7 10 12 15 17 10"/>
  <line x1="12" y1="15" x2="12" y2="3"/>
</svg>
`.trim();

const SPINNER_ICON_SVG = `
<svg class="gne-spinner" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
  <circle cx="12" cy="12" r="9" opacity="0.25"/>
  <path d="M21 12a9 9 0 0 0-9-9"/>
</svg>
`.trim();

const CANCEL_ICON_SVG = `
<svg class="gne-cancel-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
  <rect x="6" y="6" width="12" height="12" rx="2"/>
</svg>
`.trim();

const SUCCESS_ICON_SVG = `
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <polyline points="20 6 9 17 4 12"/>
</svg>
`.trim();

const ERROR_ICON_SVG = `
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <circle cx="12" cy="12" r="9"/>
  <line x1="12" y1="8" x2="12" y2="12"/>
  <line x1="12" y1="16" x2="12.01" y2="16"/>
</svg>
`.trim();

const INFO_ICON_SVG = `
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <circle cx="12" cy="12" r="9"/>
  <line x1="12" y1="16" x2="12" y2="12"/>
  <line x1="12" y1="8" x2="12.01" y2="8"/>
</svg>
`.trim();

export function ensureInjectedStyles(): void {
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    @keyframes gne-spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes gne-pulse {
      0% {
        box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.55);
      }
      100% {
        box-shadow: 0 0 0 8px rgba(99, 102, 241, 0);
      }
    }
    @keyframes gne-pop {
      0% { transform: scale(0.92); }
      55% { transform: scale(1.05); }
      100% { transform: scale(1); }
    }
    @keyframes gne-shake {
      0%, 100% { transform: translateX(0); }
      22% { transform: translateX(-3px); }
      45% { transform: translateX(3px); }
      70% { transform: translateX(-2px); }
      88% { transform: translateX(2px); }
    }
    #${BUTTON_ID} {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      height: 28px;
      padding: 0 9px;
      margin-right: 6px;
      border: 1px solid rgba(128, 128, 128, 0.28);
      border-radius: 999px;
      background-color: transparent;
      color: inherit;
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      line-height: 1;
      cursor: pointer;
      vertical-align: middle;
      white-space: nowrap;
      flex-shrink: 0;
      user-select: none;
      transition:
        background-color 0.16s ease,
        border-color 0.16s ease,
        color 0.16s ease,
        opacity 0.16s ease,
        transform 0.1s ease;
    }
    #${BUTTON_ID}:hover:not(:disabled) {
      background-color: rgba(128, 128, 128, 0.16);
      border-color: rgba(128, 128, 128, 0.48);
    }
    #${BUTTON_ID}:active:not(:disabled) {
      transform: scale(0.95);
      background-color: rgba(128, 128, 128, 0.24);
    }
    #${BUTTON_ID}:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    #${BUTTON_ID}[data-pulse="true"] {
      animation: gne-pulse 0.42s ease-out;
    }
    #${BUTTON_ID}[data-state="exporting"] {
      border-color: rgba(99, 102, 241, 0.72);
      background-color: rgba(99, 102, 241, 0.12);
      background-image: linear-gradient(
        90deg,
        rgba(99, 102, 241, 0.28) var(--gne-progress, 0%),
        transparent var(--gne-progress, 0%)
      );
      color: inherit;
    }
    #${BUTTON_ID}[data-state="exporting"]:hover {
      border-color: rgba(239, 68, 68, 0.65);
      background-color: rgba(239, 68, 68, 0.12);
    }
    #${BUTTON_ID}[data-state="exporting"] .gne-spinner {
      animation: gne-spin 0.8s linear infinite;
      display: inline-block;
    }
    #${BUTTON_ID}[data-state="exporting"] .gne-cancel-icon {
      display: none;
    }
    #${BUTTON_ID}[data-state="exporting"]:hover .gne-spinner {
      display: none;
    }
    #${BUTTON_ID}[data-state="exporting"]:hover .gne-cancel-icon {
      display: inline-block;
    }
    #${BUTTON_ID}[data-state="success"] {
      border-color: rgba(34, 197, 94, 0.75);
      background-color: rgba(34, 197, 94, 0.16);
      color: #22c55e;
      animation: gne-pop 0.26s ease-out;
    }
    #${BUTTON_ID}[data-state="error"] {
      border-color: rgba(239, 68, 68, 0.78);
      background-color: rgba(239, 68, 68, 0.16);
      color: #ef4444;
      animation: gne-shake 0.34s ease-in-out;
    }
    #${BUTTON_ID} .gne-count,
    #${BUTTON_ID} .gne-label {
      font-variant-numeric: tabular-nums;
      font-size: 11.5px;
      line-height: 1;
    }
    #${TOAST_ID} {
      position: fixed;
      left: 20px;
      bottom: 20px;
      z-index: 2147483647;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      max-width: 360px;
      padding: 9px 13px;
      border-radius: 10px;
      background: rgba(24, 25, 29, 0.94);
      color: #f9fafb;
      border: 1px solid rgba(99, 102, 241, 0.45);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.34);
      backdrop-filter: blur(8px);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 12.5px;
      font-weight: 500;
      line-height: 1.45;
      pointer-events: none;
      opacity: 0;
      transform: translateY(-4px) scale(0.98);
      transition: opacity 0.18s ease, transform 0.18s ease;
    }
    #${TOAST_ID}[data-visible="true"] {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
    #${TOAST_ID} .gne-toast-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: #818cf8;
    }
    #${TOAST_ID}[data-tone="success"] {
      border-color: rgba(34, 197, 94, 0.55);
      box-shadow: 0 10px 28px rgba(16, 185, 129, 0.18), 0 6px 18px rgba(0, 0, 0, 0.3);
    }
    #${TOAST_ID}[data-tone="success"] .gne-toast-icon {
      color: #4ade80;
    }
    #${TOAST_ID}[data-tone="error"] {
      background: rgba(69, 10, 10, 0.95);
      border-color: rgba(248, 113, 113, 0.65);
      color: #fee2e2;
    }
    #${TOAST_ID}[data-tone="error"] .gne-toast-icon {
      color: #f87171;
    }
  `;
  (document.head || document.documentElement).appendChild(style);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class SourceDownloadButtonController {
  private button: HTMLButtonElement | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private feedbackTimer: ReturnType<typeof setTimeout> | null = null;
  private pulseTimer: ReturnType<typeof setTimeout> | null = null;
  private state: ButtonState = 'idle';
  private checkedCount = 0;
  private selectAllChecked = false;
  private lastIdleSignature = '';
  private readonly onClickHandler: () => void;

  constructor(onClick: () => void) {
    this.onClickHandler = onClick;
  }

  public getState(): ButtonState {
    return this.state;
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
      btn.dataset.state = 'idle';
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        this.onClickHandler();
      });
      this.button = btn;
    }

    if (
      this.button.parentElement !== anchor.insertParent ||
      this.button.nextElementSibling !== anchor.referenceNode
    ) {
      anchor.insertParent.insertBefore(this.button, anchor.referenceNode);
      this.lastIdleSignature = '';
    }

    if (this.state === 'idle') {
      this.renderIdle();
    }
  }

  public unmount(): void {
    if (this.button && this.button.isConnected) {
      this.button.remove();
    }
  }

  public updateSelection(checkedCount: number, selectAllChecked: boolean): void {
    this.checkedCount = checkedCount;
    this.selectAllChecked = selectAllChecked;
    if (this.state === 'idle') {
      this.renderIdle();
    }
  }

  public triggerClickPulse(): void {
    if (!this.button) return;
    if (this.pulseTimer) {
      clearTimeout(this.pulseTimer);
      this.pulseTimer = null;
    }
    delete this.button.dataset.pulse;
    // Force reflow so rapid re-clicks replay animation cleanly
    void this.button.offsetWidth;
    this.button.dataset.pulse = 'true';
    this.pulseTimer = setTimeout(() => {
      if (this.button) {
        delete this.button.dataset.pulse;
      }
      this.pulseTimer = null;
    }, 450);
  }

  public setExporting(exporting: boolean, done = 0, total = 0): void {
    this.clearFeedbackTimer();

    if (!exporting) {
      this.state = 'idle';
      if (this.button) {
        this.button.dataset.state = 'idle';
        this.button.style.removeProperty('--gne-progress');
      }
      this.lastIdleSignature = '';
      this.renderIdle();
      return;
    }

    this.state = 'exporting';
    if (!this.button) return;

    this.button.dataset.state = 'exporting';
    this.button.disabled = false;

    const pct = total > 0 ? Math.min(100, Math.max(8, Math.round((done / total) * 100))) : 25;
    this.button.style.setProperty('--gne-progress', `${pct}%`);

    const progressText = total > 0 ? `${done}/${total}` : '导出中';
    this.button.innerHTML = `${SPINNER_ICON_SVG}${CANCEL_ICON_SVG}<span class="gne-count">${progressText}</span>`;
    this.button.title = '导出中，点击可取消';
    this.button.setAttribute('aria-label', `导出中 ${progressText}，点击取消`);
  }

  public setSuccess(label = '已导出', durationMs = 2000): void {
    this.clearFeedbackTimer();
    this.state = 'success';
    if (!this.button) return;

    this.button.dataset.state = 'success';
    this.button.style.removeProperty('--gne-progress');
    this.button.disabled = false;
    this.button.innerHTML = `${SUCCESS_ICON_SVG}<span class="gne-label">${escapeHtml(label)}</span>`;
    this.button.title = label;
    this.button.setAttribute('aria-label', label);

    this.feedbackTimer = setTimeout(() => {
      this.resetToIdle();
    }, durationMs);
  }

  public setError(label = '失败', durationMs = 2400): void {
    this.clearFeedbackTimer();
    this.state = 'error';
    if (!this.button) return;

    this.button.dataset.state = 'error';
    this.button.style.removeProperty('--gne-progress');
    this.button.disabled = false;
    this.button.innerHTML = `${ERROR_ICON_SVG}<span class="gne-label">${escapeHtml(label)}</span>`;
    this.button.title = label;
    this.button.setAttribute('aria-label', label);

    this.feedbackTimer = setTimeout(() => {
      this.resetToIdle();
    }, durationMs);
  }

  public showToast(message: string, tone: ToastTone = 'info'): void {
    ensureInjectedStyles();
    let toast = document.getElementById(TOAST_ID);
    if (!toast) {
      toast = document.createElement('div');
      toast.id = TOAST_ID;
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }

    const iconSvg =
      tone === 'success'
        ? SUCCESS_ICON_SVG
        : tone === 'error'
          ? ERROR_ICON_SVG
          : INFO_ICON_SVG;

    toast.innerHTML = `<span class="gne-toast-icon">${iconSvg}</span><span class="gne-toast-text">${escapeHtml(message)}</span>`;
    toast.dataset.tone = tone;
    this.positionToast(toast);
    toast.dataset.visible = 'true';

    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    const stayMs = tone === 'error' ? 4500 : 3000;
    this.toastTimer = setTimeout(() => {
      if (toast) {
        delete toast.dataset.visible;
      }
      this.toastTimer = null;
    }, stayMs);
  }

  private positionToast(toast: HTMLElement): void {
    if (this.button && this.button.isConnected) {
      const btnRect = this.button.getBoundingClientRect();
      if (btnRect.width > 0 && btnRect.height > 0) {
        const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
        const vh = window.innerHeight || document.documentElement.clientHeight || 800;
        const estimatedWidth = Math.min(360, Math.max(180, toast.offsetWidth || 280));
        const estimatedHeight = toast.offsetHeight || 42;
        const left = Math.min(vw - estimatedWidth - 12, Math.max(12, btnRect.left));
        const top = Math.min(vh - estimatedHeight - 12, Math.max(12, btnRect.bottom + 8));

        toast.style.left = `${Math.round(left)}px`;
        toast.style.top = `${Math.round(top)}px`;
        toast.style.bottom = 'auto';
        return;
      }
    }

    toast.style.left = '20px';
    toast.style.bottom = '20px';
    toast.style.top = 'auto';
  }

  private clearFeedbackTimer(): void {
    if (this.feedbackTimer) {
      clearTimeout(this.feedbackTimer);
      this.feedbackTimer = null;
    }
  }

  private resetToIdle(): void {
    this.clearFeedbackTimer();
    this.state = 'idle';
    if (this.button) {
      this.button.dataset.state = 'idle';
      this.button.style.removeProperty('--gne-progress');
    }
    this.lastIdleSignature = '';
    this.renderIdle();
  }

  private renderIdle(): void {
    if (!this.button || this.state !== 'idle') return;
    const hasSelection = this.checkedCount > 0 || this.selectAllChecked;
    const signature = `${hasSelection ? 1 : 0}:${this.checkedCount}:${this.selectAllChecked ? 1 : 0}`;
    if (this.lastIdleSignature === signature && this.button.dataset.state === 'idle') {
      return;
    }
    this.lastIdleSignature = signature;

    this.button.dataset.state = 'idle';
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
