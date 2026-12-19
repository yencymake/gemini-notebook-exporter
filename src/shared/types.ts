export type ExtractMode = 'auto' | 'rpc' | 'dom';

export interface ExportSettings {
  packAsZip: boolean;
  includeFrontmatter: boolean;
  extractMode: ExtractMode;
}

export const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  packAsZip: true,
  includeFrontmatter: false,
  extractMode: 'auto',
};

export interface SourceMeta {
  id: string;
  title: string;
  url?: string;
  sourceType?: number | string;
}

export interface NoteRecord {
  id: string;
  title: string;
  content: string;
  isHtml?: boolean;
}

export interface NotebookIndex {
  notebookId: string;
  notebookTitle: string;
  sources: SourceMeta[];
  notes: NoteRecord[];
}

export interface ExportedDoc {
  id?: string;
  title: string;
  markdown: string;
  sourceUrl?: string;
  notebookTitle?: string;
  exportedAt?: string;
}

export interface CheckedDomItem {
  title: string;
  rawText: string;
  isGroupHeader: boolean;
  groupCount?: number;
  isExpanded?: boolean;
  rowElement?: HTMLElement;
}

export interface SelectionState {
  hasSelectAll: boolean;
  selectAllChecked: boolean;
  totalRows: number;
  checkedItems: CheckedDomItem[];
  selectedCount: number;
  visibleSourceTitles: string[];
  uncheckedCollapsedGroupCount: number;
}

export interface BridgeContextInfo {
  notebookId: string | null;
  hasAtToken: boolean;
  hasBlToken: boolean;
  hasFSid: boolean;
  cachedSourcesCount: number;
  cachedNotesCount: number;
  notebookTitle: string;
  cachedSourcesPreview?: Array<{ title: string; sourceType?: number | string }>;
  lastSourceAstSample?: unknown;
}

export type BridgeAction =
  | 'GET_CONTEXT'
  | 'FETCH_NOTEBOOK_INDEX'
  | 'FETCH_SOURCE_CONTENT';

export interface BridgeRequest {
  namespace: 'GNE_BRIDGE';
  direction: 'TO_MAIN';
  requestId: string;
  action: BridgeAction;
  payload?: {
    notebookId?: string;
    sourceId?: string;
  };
}

export interface BridgeResponse<T = unknown> {
  namespace: 'GNE_BRIDGE';
  direction: 'TO_ISOLATED';
  requestId: string;
  ok: boolean;
  data?: T;
  error?: string;
}

export interface DiagnosticSnapshot {
  timestamp: string;
  url: string;
  notebookId: string | null;
  selectAllFound: boolean;
  selectAllChecked: boolean;
  totalRowCandidates: number;
  checkedCount: number;
  checkedTitlesPreview: string[];
  buttonMounted: boolean;
  bridge: BridgeContextInfo | null;
  domHints: {
    selectAllSelectorMatched: string | null;
    rowSelectorMatched: string | null;
  };
}

export type PopupMessage =
  | { type: 'GNE_GET_DIAGNOSTICS' }
  | { type: 'GNE_SETTINGS_UPDATED'; settings: ExportSettings };
