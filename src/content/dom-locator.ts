import type {
  BridgeContextInfo,
  CheckedDomItem,
  DiagnosticSnapshot,
  SelectionState,
} from '../shared/types';
import { extractNotebookIdFromUrl } from '../core/batchexecute';

export interface SelectAllAnchor {
  rowElement: HTMLElement;
  insertParent: HTMLElement;
  referenceNode: HTMLElement;
  checkboxElement: HTMLElement | null;
  selectorMatched: string;
}

const SELECT_ALL_TEXT_RE =
  /^(全选|选择所有来源|全选来源|全選|選擇所有來源|全選來源|Select all(?:\s+sources)?|すべて選択|すべてのソースを選択|모두 선택|모든 소스 선택|Seleccionar todo(?:s(?:\s+las\s+fuentes)?)?|Selecionar tudo|Selecionar todas(?:\s+as\s+fontes)?|Tout sélectionner|Sélectionner toutes?(?:\s+les\s+sources)?|Alle auswählen|Alle Quellen auswählen|Chọn tất cả|Chọn tất cả nguồn|Pilih semua|Pilih semua sumber|सभी चुनें|सभी स्रोत चुनें|Seleziona tutto|Seleziona tutte(?:\s+le\s+fonti)?|Tümünü seç|Tüm kaynakları seç|Выбрать все|Выбрать все источники|เลือกทั้งหมด|เลือกแหล่งข้อมูลทั้งหมด|تحديد الكل|تحديد كل المصادر)$/i;
const GROUP_COUNT_RE =
  /[（(]\s*(\d+)\s*(?:条|條|项|項|个|個|件|개|mục|รายการ|items?|sources?|elementos?|itens?|éléments?|elementi|Elemente?|Quellen?|öğeler?|элементов|элемента|элемент|عناصر|عنصر)\s*[）)]\s*$/i;

const SELECT_ALL_CONTAINER_SELECTORS = [
  '.select-all-sources-container',
  '[data-test-id*="select-all"]',
  '[class*="select-all"]',
];

const SOURCE_ROW_SELECTORS = [
  '.single-source-container',
  '[data-test-id*="source-item"]',
  '[class*="single-source"]',
  '[class*="source-item"]',
  '[class*="source-row"]',
];

const CHECKBOX_SELECTOR =
  'mat-checkbox, [role="checkbox"], input[type="checkbox"], .mdc-checkbox';

const ICON_AND_CHECKBOX_NOISE_SELECTOR = [
  'mat-icon',
  '.material-icons',
  '.material-symbols-outlined',
  '.material-symbols-rounded',
  'svg',
  'mat-checkbox',
  '[role="checkbox"]',
  'input[type="checkbox"]',
  '.mdc-checkbox',
  '[aria-hidden="true"]',
].join(', ');

const NOISE_WITHIN_ROW_SELECTOR = [
  ICON_AND_CHECKBOX_NOISE_SELECTOR,
  'button[mat-icon-button]',
  'button.mat-mdc-icon-button',
  'button[aria-haspopup]',
  'button[aria-label*="更多"]',
  'button[aria-label*="More" i]',
  'button[aria-label*="Menu" i]',
  'button[aria-label*="选项"]',
].join(', ');

const EXPLICIT_TITLE_SELECTORS = [
  '.source-title',
  '[class*="source-title"]',
  '[class*="item-title"]',
  '[class*="source-name"]',
  '[data-test-id*="title"]',
];

const GENERIC_ARIA_LABEL_RE =
  /^(更多|选项|菜单|选择|关闭|删除|more|options?|menu|select|close|delete|その他|メニュー|閉じる|더보기|메뉴|닫기|más|opciones|menú|cerrar|mais|opções|fechar|plus|fermer|mehr|menü|schließen|thêm|tùy chọn|đóng|lainnya|opsi|tutup|अधिक|विकल्प|बंद करें|altro|opzioni|chiudi|daha fazla|seçenekler|kapat|ещё|параметры|закрыть|เพิ่มเติม|ตัวเลือก|ปิด|المزيد|خيارات|إغلاق)$/i;

export function isCheckboxChecked(el: Element | null): boolean {
  if (!el) return false;

  if (el instanceof HTMLInputElement && el.type === 'checkbox') {
    return el.checked;
  }

  const input = el.querySelector('input[type="checkbox"]');
  if (input instanceof HTMLInputElement && input.checked) {
    return true;
  }

  if (el.getAttribute('aria-checked') === 'true') {
    return true;
  }
  const innerRoleCheckbox = el.querySelector('[role="checkbox"]');
  if (innerRoleCheckbox?.getAttribute('aria-checked') === 'true') {
    return true;
  }

  const classList = el.classList;
  if (
    classList.contains('mat-mdc-checkbox-checked') ||
    classList.contains('mdc-checkbox--selected') ||
    classList.contains('mat-checkbox-checked')
  ) {
    return true;
  }

  if (el.querySelector('.mdc-checkbox--selected, .mat-mdc-checkbox-checked')) {
    return true;
  }

  return false;
}

function cleanTextFromClone(el: Element, selector: string): string {
  const clone = el.cloneNode(true) as Element;
  const noiseNodes = clone.querySelectorAll(selector);
  for (const node of noiseNodes) {
    node.remove();
  }
  return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export function extractCleanTitle(rowEl: Element): string {
  // 1. Prefer explicit title sub-element if present
  for (const selector of EXPLICIT_TITLE_SELECTORS) {
    const titleEl = rowEl.querySelector(selector);
    if (titleEl) {
      const text = cleanTextFromClone(titleEl, ICON_AND_CHECKBOX_NOISE_SELECTOR);
      if (text) return text;
    }
  }

  // 2. Fallback to cloning entire row while keeping text inside role="button" / clickable containers
  const rowText = cleanTextFromClone(rowEl, NOISE_WITHIN_ROW_SELECTOR);
  if (rowText) return rowText;

  // 3. Fallback to non-generic title / aria-label attributes
  const candidates = [rowEl, ...Array.from(rowEl.querySelectorAll('[role="button"], button, [title]'))];
  for (const cand of candidates) {
    const attrTitle = cand.getAttribute('title')?.trim();
    if (attrTitle && !GENERIC_ARIA_LABEL_RE.test(attrTitle)) {
      return attrTitle.replace(/\s+/g, ' ');
    }
    const ariaLabel = cand.getAttribute('aria-label')?.trim();
    if (ariaLabel && !GENERIC_ARIA_LABEL_RE.test(ariaLabel)) {
      return ariaLabel.replace(/\s+/g, ' ');
    }
  }

  return '';
}

function findCheckboxNear(container: Element): HTMLElement | null {
  const direct = container.querySelector(CHECKBOX_SELECTOR);
  if (direct instanceof HTMLElement) {
    return direct;
  }
  return null;
}

function findRowContainerForLabel(labelEl: HTMLElement): HTMLElement {
  let curr: HTMLElement | null = labelEl;
  for (let i = 0; i < 4 && curr; i += 1) {
    const parent: HTMLElement | null = curr.parentElement;
    if (!parent) break;
    if (parent.querySelector(CHECKBOX_SELECTOR)) {
      return parent;
    }
    curr = parent;
  }
  return labelEl.parentElement ?? labelEl;
}

export function findSelectAllAnchor(root: ParentNode = document): SelectAllAnchor | null {
  // Strategy 1: Known container selectors
  for (const selector of SELECT_ALL_CONTAINER_SELECTORS) {
    const matched = root.querySelector(selector);
    if (matched instanceof HTMLElement) {
      const container = findCheckboxNear(matched)
        ? matched
        : findRowContainerForLabel(matched);
      const checkbox = findCheckboxNear(container);
      if (!checkbox) continue;

      const labelCandidate = Array.from(container.querySelectorAll('span, label, div, p')).find(
        (el): el is HTMLElement =>
          el instanceof HTMLElement &&
          el.children.length === 0 &&
          SELECT_ALL_TEXT_RE.test((el.textContent ?? '').trim()),
      );
      const referenceNode =
        labelCandidate && labelCandidate.parentElement
          ? labelCandidate
          : checkbox.parentElement
            ? checkbox
            : (container.lastElementChild as HTMLElement | null) ?? container;
      const insertParent = referenceNode.parentElement ?? container;
      return {
        rowElement: container,
        insertParent,
        referenceNode,
        checkboxElement: checkbox,
        selectorMatched: selector,
      };
    }
  }

  // Strategy 2: Text match for "全选" / "Select all" near a checkbox
  const textCandidates = root.querySelectorAll('span, label, div, p');
  for (const el of textCandidates) {
    if (!(el instanceof HTMLElement)) continue;
    if (el.children.length > 0) continue;
    const text = (el.textContent ?? '').trim();
    if (!SELECT_ALL_TEXT_RE.test(text)) continue;

    const rowElement = findRowContainerForLabel(el);
    const checkbox = findCheckboxNear(rowElement);
    if (!checkbox) continue;

    // If the label and checkbox share an immediate wrapper, insert before that wrapper or the label
    const insertParent = el.parentElement ?? rowElement;
    return {
      rowElement,
      insertParent,
      referenceNode: el,
      checkboxElement: checkbox,
      selectorMatched: `text:${text}`,
    };
  }

  // Strategy 3: Checkbox aria-label fallback
  const ariaCheckboxes = root.querySelectorAll(CHECKBOX_SELECTOR);
  for (const cb of ariaCheckboxes) {
    if (!(cb instanceof HTMLElement)) continue;
    const label =
      cb.getAttribute('aria-label') ??
      cb.querySelector('input')?.getAttribute('aria-label') ??
      '';
    if (SELECT_ALL_TEXT_RE.test(label.trim())) {
      const rowElement = cb.parentElement ?? cb;
      return {
        rowElement,
        insertParent: rowElement,
        referenceNode: cb,
        checkboxElement: cb,
        selectorMatched: `aria:${label.trim()}`,
      };
    }
  }

  // Strategy 4: Language-agnostic structural fallback above source list
  const firstSourceRow = SOURCE_ROW_SELECTORS.map((sel) => root.querySelector(sel)).find(
    (el): el is HTMLElement => el instanceof HTMLElement,
  );
  if (firstSourceRow) {
    let container: HTMLElement | null = firstSourceRow.parentElement;
    for (let depth = 0; depth < 6 && container; depth += 1) {
      const candidateCheckboxes = Array.from(container.querySelectorAll(CHECKBOX_SELECTOR)).filter(
        (cb): cb is HTMLElement =>
          cb instanceof HTMLElement &&
          !cb.parentElement?.closest(CHECKBOX_SELECTOR) &&
          !SOURCE_ROW_SELECTORS.some((sel) => Boolean(cb.closest(sel))) &&
          Boolean(cb.compareDocumentPosition(firstSourceRow) & Node.DOCUMENT_POSITION_FOLLOWING),
      );

      if (candidateCheckboxes.length > 0) {
        const cb = candidateCheckboxes[candidateCheckboxes.length - 1];
        const prev = cb.previousElementSibling;
        const isShortLabel =
          prev instanceof HTMLElement &&
          prev.matches('span, label, div, p') &&
          prev.children.length === 0 &&
          (prev.textContent ?? '').trim().length > 0 &&
          (prev.textContent ?? '').trim().length <= 40;

        const referenceNode = isShortLabel ? prev : cb;
        const insertParent = referenceNode.parentElement ?? container;
        const rowElement = cb.parentElement ?? container;
        return {
          rowElement,
          insertParent,
          referenceNode,
          checkboxElement: cb,
          selectorMatched: 'structural:above-source-list',
        };
      }
      container = container.parentElement;
    }
  }

  return null;
}

function findSourceRows(
  root: ParentNode,
  selectAllAnchor: SelectAllAnchor | null,
): { rows: HTMLElement[]; selectorMatched: string | null } {
  for (const selector of SOURCE_ROW_SELECTORS) {
    const matched = Array.from(root.querySelectorAll(selector)).filter(
      (el): el is HTMLElement =>
        el instanceof HTMLElement &&
        (!selectAllAnchor || !selectAllAnchor.rowElement.contains(el)) &&
        !el.contains(selectAllAnchor?.rowElement ?? null) &&
        Boolean(el.querySelector(CHECKBOX_SELECTOR)),
    );
    if (matched.length > 0) {
      return { rows: matched, selectorMatched: selector };
    }
  }

  // Structural fallback: find rows with checkboxes inside the source list sibling/container below selectAll
  if (selectAllAnchor) {
    const panelContainer =
      selectAllAnchor.rowElement.closest('section, aside, [class*="panel"], [class*="sources"]') ??
      selectAllAnchor.rowElement.parentElement?.parentElement ??
      root;

    const checkboxes = Array.from(panelContainer.querySelectorAll(CHECKBOX_SELECTOR)).filter(
      (cb): cb is HTMLElement =>
        cb instanceof HTMLElement &&
        cb !== selectAllAnchor.checkboxElement &&
        !selectAllAnchor.rowElement.contains(cb),
    );

    const rows: HTMLElement[] = [];
    const seen = new Set<HTMLElement>();
    for (const cb of checkboxes) {
      // Walk up to the row element that contains title text + checkbox, without enclosing other checkboxes
      let candidate: HTMLElement | null = cb.parentElement;
      let chosen: HTMLElement | null = null;
      for (let i = 0; i < 4 && candidate; i += 1) {
        const cbCount = candidate.querySelectorAll(CHECKBOX_SELECTOR).length;
        if (cbCount > 1) break;
        if (extractCleanTitle(candidate).length > 0) {
          chosen = candidate;
        }
        candidate = candidate.parentElement;
      }
      if (chosen && !seen.has(chosen)) {
        seen.add(chosen);
        rows.push(chosen);
      }
    }
    if (rows.length > 0) {
      return { rows, selectorMatched: 'structural:panel-checkboxes' };
    }
  }

  return { rows: [], selectorMatched: null };
}

export function getSelectionState(root: ParentNode = document): SelectionState {
  const anchor = findSelectAllAnchor(root);
  const selectAllChecked = anchor ? isCheckboxChecked(anchor.checkboxElement) : false;
  const { rows } = findSourceRows(root, anchor);

  const checkedItems: CheckedDomItem[] = [];
  for (const row of rows) {
    const cb = findCheckboxNear(row);
    if (!isCheckboxChecked(cb)) continue;
    const rawText = extractCleanTitle(row);
    const groupMatch = rawText.match(GROUP_COUNT_RE);
    const title = groupMatch ? rawText.replace(GROUP_COUNT_RE, '').trim() : rawText;

    checkedItems.push({
      title: title || rawText || 'Untitled',
      rawText,
      isGroupHeader: Boolean(groupMatch),
      groupCount: groupMatch ? Number(groupMatch[1]) : undefined,
      rowElement: row,
    });
  }

  return {
    hasSelectAll: Boolean(anchor),
    selectAllChecked,
    totalRows: rows.length,
    checkedItems,
  };
}

export function normalizeMatchTitle(title: string): string {
  return title
    .replace(GROUP_COUNT_RE, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function collectDiagnostics(
  root: ParentNode = document,
  bridge: BridgeContextInfo | null = null,
  buttonMounted = false,
): DiagnosticSnapshot {
  const anchor = findSelectAllAnchor(root);
  const { rows, selectorMatched } = findSourceRows(root, anchor);
  const state = getSelectionState(root);

  return {
    timestamp: new Date().toISOString(),
    url: typeof window !== 'undefined' ? window.location.href : '',
    notebookId:
      typeof window !== 'undefined' ? extractNotebookIdFromUrl(window.location.href) : null,
    selectAllFound: Boolean(anchor),
    selectAllChecked: state.selectAllChecked,
    totalRowCandidates: rows.length,
    checkedCount: state.checkedItems.length,
    checkedTitlesPreview: state.checkedItems.slice(0, 10).map((item) => item.rawText),
    buttonMounted,
    bridge,
    domHints: {
      selectAllSelectorMatched: anchor?.selectorMatched ?? null,
      rowSelectorMatched: selectorMatched,
    },
  };
}
