// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getSelectionState } from '../src/content/dom-locator';
import { runExport } from '../src/providers/export-coordinator';
import { extractViaRpc } from '../src/providers/rpc-provider';
import type { ExportSettings, NotebookIndex } from '../src/shared/types';

const mockFetchNotebookIndex = vi.fn<() => Promise<NotebookIndex>>();
const mockFetchSourceContent = vi.fn<
  (sourceId: string, notebookId?: string) => Promise<{
    title?: string;
    content: string;
    isMarkdown?: boolean;
  }>
>();

vi.mock('../src/providers/bridge-client', () => ({
  fetchNotebookIndex: (...args: unknown[]) => mockFetchNotebookIndex(...(args as [])),
  fetchSourceContent: (sourceId: string, notebookId?: string) =>
    mockFetchSourceContent(sourceId, notebookId),
}));

const BASE_SETTINGS: ExportSettings = {
  packAsZip: true,
  includeFrontmatter: false,
  extractMode: 'auto',
};

describe('group header export resolution', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';

    if (!URL.createObjectURL) {
      Object.defineProperty(URL, 'createObjectURL', {
        writable: true,
        value: vi.fn(() => 'blob:mock'),
      });
    } else {
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    }
    if (!URL.revokeObjectURL) {
      Object.defineProperty(URL, 'revokeObjectURL', {
        writable: true,
        value: vi.fn(),
      });
    } else {
      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    }
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  it('silently resolves all 3 chats when only collapsed Gemini 的对话 (3 条) is checked', async () => {
    document.body.innerHTML = `
      <aside class="source-panel">
        <div class="toolbar-row">
          <span>全选</span>
          <mat-checkbox><input type="checkbox" /></mat-checkbox>
        </div>
        <div class="sources-list">
          <div class="single-source-container">
            <span class="source-title">Gemini 的对话 (3 条)</span>
            <mat-icon>arrow_drop_down</mat-icon>
            <mat-checkbox checked><input type="checkbox" checked /></mat-checkbox>
          </div>
          <div class="single-source-container">
            <span class="source-title">项目总纲.md</span>
            <mat-checkbox><input type="checkbox" /></mat-checkbox>
          </div>
        </div>
      </aside>
    `;

    mockFetchNotebookIndex.mockResolvedValue({
      notebookId: 'nb-1',
      notebookTitle: '测试笔记本',
      sources: [
        { id: 'doc-1', title: '项目总纲.md' },
        { id: 'chat-1', title: '对话一：架构讨论' },
        { id: 'chat-2', title: '对话二：接口设计' },
        { id: 'chat-3', title: '对话三：测试策略' },
      ],
      notes: [],
    });
    mockFetchSourceContent.mockImplementation(async (sourceId) => ({
      title: sourceId,
      content: `# ${sourceId}\n\n对话内容`,
      isMarkdown: true,
    }));

    const selection = getSelectionState(document);
    const result = await runExport(selection, BASE_SETTINGS);

    expect(result.exportedCount).toBe(3);
    expect(result.packedAsZip).toBe(true);
    expect(result.usedFallbackDom).toBe(false);
    expect(mockFetchSourceContent.mock.calls.map((c) => c[0]).sort()).toEqual([
      'chat-1',
      'chat-2',
      'chat-3',
    ]);
  });

  it('exports collapsed group plus 1 checked regular document (4 total) without swallowing hidden chats', async () => {
    document.body.innerHTML = `
      <aside class="source-panel">
        <div class="toolbar-row">
          <span>全选</span>
          <mat-checkbox><input type="checkbox" /></mat-checkbox>
        </div>
        <div class="sources-list">
          <div class="single-source-container">
            <span class="source-title">Gemini 的对话 (3 条)</span>
            <mat-icon>expand_more</mat-icon>
            <mat-checkbox checked><input type="checkbox" checked /></mat-checkbox>
          </div>
          <div class="single-source-container">
            <span class="source-title">项目总纲.md</span>
            <mat-checkbox checked><input type="checkbox" checked /></mat-checkbox>
          </div>
        </div>
      </aside>
    `;

    mockFetchNotebookIndex.mockResolvedValue({
      notebookId: 'nb-1',
      notebookTitle: '测试笔记本',
      sources: [
        { id: 'doc-1', title: '项目总纲.md' },
        { id: 'chat-1', title: '对话一：架构讨论' },
        { id: 'chat-2', title: '对话二：接口设计' },
        { id: 'chat-3', title: '对话三：测试策略' },
      ],
      notes: [],
    });
    mockFetchSourceContent.mockImplementation(async (sourceId) => ({
      title: sourceId,
      content: `# ${sourceId}\n\n内容`,
      isMarkdown: true,
    }));

    const selection = getSelectionState(document);
    expect(selection.selectedCount).toBe(4);
    const result = await runExport(selection, BASE_SETTINGS);

    expect(result.exportedCount).toBe(4);
    expect(mockFetchSourceContent.mock.calls.map((c) => c[0]).sort()).toEqual([
      'chat-1',
      'chat-2',
      'chat-3',
      'doc-1',
    ]);
  });

  it('exports 3 unique chats when expanded group header and all 3 children are checked', async () => {
    document.body.innerHTML = `
      <aside class="source-panel">
        <div class="toolbar-row">
          <span>全选</span>
          <mat-checkbox><input type="checkbox" /></mat-checkbox>
        </div>
        <div class="sources-list">
          <div class="single-source-container" aria-expanded="true">
            <span class="source-title">Gemini 的对话 (3 条)</span>
            <mat-icon>expand_less</mat-icon>
            <mat-checkbox checked><input type="checkbox" checked /></mat-checkbox>
          </div>
          <div class="single-source-container">
            <span class="source-title">对话一</span>
            <mat-checkbox checked><input type="checkbox" checked /></mat-checkbox>
          </div>
          <div class="single-source-container">
            <span class="source-title">对话二</span>
            <mat-checkbox checked><input type="checkbox" checked /></mat-checkbox>
          </div>
          <div class="single-source-container">
            <span class="source-title">对话三</span>
            <mat-checkbox checked><input type="checkbox" checked /></mat-checkbox>
          </div>
          <div class="single-source-container">
            <span class="source-title">其他文档.pdf</span>
            <mat-checkbox><input type="checkbox" /></mat-checkbox>
          </div>
        </div>
      </aside>
    `;

    mockFetchNotebookIndex.mockResolvedValue({
      notebookId: 'nb-1',
      notebookTitle: '测试笔记本',
      sources: [
        { id: 'doc-1', title: '其他文档.pdf' },
        { id: 'chat-1', title: '对话一' },
        { id: 'chat-2', title: '对话二' },
        { id: 'chat-3', title: '对话三' },
      ],
      notes: [],
    });
    mockFetchSourceContent.mockImplementation(async (sourceId) => ({
      title: sourceId,
      content: `# ${sourceId}\n\n内容`,
      isMarkdown: true,
    }));

    const selection = getSelectionState(document);
    expect(selection.selectedCount).toBe(3);
    const rpcRes = await extractViaRpc(selection);
    expect(rpcRes.docs).toHaveLength(3);
    expect(rpcRes.unresolvedGroupHeaders).toHaveLength(0);
    expect(rpcRes.unmatchedItems).toHaveLength(0);
    expect(rpcRes.docs.map((d) => d.id).sort()).toEqual(['chat-1', 'chat-2', 'chat-3']);
  });

  it('temporarily expands checked group, restores collapsed state, and exports only its 2 chats when another collapsed group exists', async () => {
    document.body.innerHTML = `
      <aside class="source-panel">
        <div class="toolbar-row">
          <span>全选</span>
          <mat-checkbox><input type="checkbox" /></mat-checkbox>
        </div>
        <div class="sources-list" id="list">
          <div class="single-source-container" id="group-a" aria-expanded="false">
            <button type="button" id="toggle-a"><mat-icon>expand_more</mat-icon></button>
            <span class="source-title">Gemini 的对话 (2 条)</span>
            <mat-checkbox checked><input type="checkbox" checked /></mat-checkbox>
          </div>
          <div class="single-source-container" id="group-b" aria-expanded="false">
            <button type="button" id="toggle-b"><mat-icon>expand_more</mat-icon></button>
            <span class="source-title">另一组对话 (2 条)</span>
            <mat-checkbox><input type="checkbox" /></mat-checkbox>
          </div>
        </div>
      </aside>
    `;

    let expandedA = false;
    const toggleA = document.getElementById('toggle-a') as HTMLButtonElement;
    const groupA = document.getElementById('group-a') as HTMLElement;
    const list = document.getElementById('list') as HTMLElement;

    toggleA.addEventListener('click', () => {
      expandedA = !expandedA;
      groupA.setAttribute('aria-expanded', String(expandedA));
      if (expandedA) {
        const c1 = document.createElement('div');
        c1.className = 'single-source-container child-a';
        c1.innerHTML =
          '<span class="source-title">A组对话1</span><mat-checkbox checked><input type="checkbox" checked /></mat-checkbox>';
        const c2 = document.createElement('div');
        c2.className = 'single-source-container child-a';
        c2.innerHTML =
          '<span class="source-title">A组对话2</span><mat-checkbox checked><input type="checkbox" checked /></mat-checkbox>';
        list.append(c1, c2);
      } else {
        list.querySelectorAll('.child-a').forEach((el) => el.remove());
      }
    });

    mockFetchNotebookIndex.mockResolvedValue({
      notebookId: 'nb-1',
      notebookTitle: '测试笔记本',
      sources: [
        { id: 'a1', title: 'A组对话1' },
        { id: 'a2', title: 'A组对话2' },
        { id: 'b1', title: 'B组对话1' },
        { id: 'b2', title: 'B组对话2' },
      ],
      notes: [],
    });
    mockFetchSourceContent.mockImplementation(async (sourceId) => ({
      title: sourceId,
      content: `# ${sourceId}\n\n内容`,
      isMarkdown: true,
    }));

    const selection = getSelectionState(document);
    expect(selection.uncheckedCollapsedGroupCount).toBe(1);

    const directRpc = await extractViaRpc(selection);
    expect(directRpc.docs).toHaveLength(0);
    expect(directRpc.unresolvedGroupHeaders).toHaveLength(1);

    const result = await runExport(selection, BASE_SETTINGS);
    expect(result.exportedCount).toBe(2);
    expect(result.packedAsZip).toBe(true);
    expect(expandedA).toBe(false);
    expect(groupA.getAttribute('aria-expanded')).toBe('false');
    expect(list.querySelectorAll('.child-a')).toHaveLength(0);
    expect(mockFetchSourceContent.mock.calls.map((c) => c[0]).sort()).toEqual(['a1', 'a2']);
  });

  it('downloads a single .md directly when a collapsed group contains only 1 chat', async () => {
    document.body.innerHTML = `
      <aside class="source-panel">
        <div class="toolbar-row">
          <span>全选</span>
          <mat-checkbox><input type="checkbox" /></mat-checkbox>
        </div>
        <div class="sources-list">
          <div class="single-source-container">
            <span class="source-title">Gemini 的对话 (1 条)</span>
            <mat-icon>expand_more</mat-icon>
            <mat-checkbox checked><input type="checkbox" checked /></mat-checkbox>
          </div>
          <div class="single-source-container">
            <span class="source-title">说明文档.md</span>
            <mat-checkbox><input type="checkbox" /></mat-checkbox>
          </div>
        </div>
      </aside>
    `;

    mockFetchNotebookIndex.mockResolvedValue({
      notebookId: 'nb-1',
      notebookTitle: '测试笔记本',
      sources: [
        { id: 'doc-1', title: '说明文档.md' },
        { id: 'chat-only', title: '唯一的一条对话' },
      ],
      notes: [],
    });
    mockFetchSourceContent.mockResolvedValue({
      title: '唯一的一条对话',
      content: '# 唯一的一条对话\n\n单条内容',
      isMarkdown: true,
    });

    const selection = getSelectionState(document);
    const result = await runExport(selection, BASE_SETTINGS);

    expect(result.exportedCount).toBe(1);
    expect(result.packedAsZip).toBe(false);
    expect(result.filename).toBe('唯一的一条对话.md');
  });
});
