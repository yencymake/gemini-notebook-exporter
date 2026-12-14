import { describe, expect, it } from 'vitest';
import {
  buildBatchExecuteBody,
  buildBatchExecuteUrl,
  extractAstSample,
  extractNotebookIdFromUrl,
  parseBatchExecuteResponse,
  parseNotesList,
  parseNotebookSources,
  parseSourceFullText,
} from '../src/core/batchexecute';

describe('batchexecute helpers', () => {
  it('extracts notebook ID from notebook.google.com and notebooklm.google.com URLs', () => {
    expect(
      extractNotebookIdFromUrl('https://notebook.google.com/notebook/abc-123_XYZ?hl=zh-CN'),
    ).toBe('abc-123_XYZ');
    expect(
      extractNotebookIdFromUrl('https://notebooklm.google.com/notebook/9a8b7c6d-1234/edit'),
    ).toBe('9a8b7c6d-1234');
    expect(extractNotebookIdFromUrl('https://notebook.google.com/')).toBeNull();
  });

  it('builds batchexecute URL and encoded form body', () => {
    const url = buildBatchExecuteUrl(
      'https://notebook.google.com',
      'hizoJc',
      'nb-42',
      'boq_labs_build_123',
      '987654321',
    );
    expect(url).toContain('https://notebook.google.com/_/LabsTailwindUi/data/batchexecute');
    expect(url).toContain('rpcids=hizoJc');
    expect(url).toContain('source-path=%2Fnotebook%2Fnb-42');
    expect(url).toContain('bl=boq_labs_build_123');
    expect(url).toContain('f.sid=987654321');

    const body = buildBatchExecuteBody('hizoJc', [['src-1'], [2], [2]], 'csrf-token-xyz');
    const params = new URLSearchParams(body);
    expect(params.get('at')).toBe('csrf-token-xyz');
    expect(params.get('f.req')).toBe(
      JSON.stringify([[['hizoJc', JSON.stringify([['src-1'], [2], [2]]), null, 'generic']]]),
    );
  });

  it('parses chunked batchexecute response with )]}\' prefix and multiple frames', () => {
    const innerNotebook = JSON.stringify([
      [
        'AI 研究笔记',
        [
          [['src-11111111', '论文精读：Attention Is All You Need', ['https://arxiv.org/abs/1706.03762']]],
          [['src-22222222', '实验记录表', [null, null, null, null, 2]]],
        ],
      ],
    ]);

    const raw = [
      ")]}'",
      '',
      '185',
      JSON.stringify([['wrb.fr', 'rLM1Ne', innerNotebook, null, null, null, 'generic']]),
      '25',
      JSON.stringify([['e', 4, null, null, 210]]),
    ].join('\n');

    const frames = parseBatchExecuteResponse(raw);
    expect(frames).toHaveLength(1);
    expect(frames[0].rpcId).toBe('rLM1Ne');

    const parsed = parseNotebookSources(frames[0].data);
    expect(parsed.notebookTitle).toBe('AI 研究笔记');
    expect(parsed.sources).toHaveLength(2);
    expect(parsed.sources[0]).toMatchObject({
      id: 'src-11111111',
      title: '论文精读：Attention Is All You Need',
      url: 'https://arxiv.org/abs/1706.03762',
    });
    expect(parsed.sources[1]).toMatchObject({
      id: 'src-22222222',
      title: '实验记录表',
    });
  });

  it('parses cFji9 notes list and hizoJc source full text while ignoring UUID noise', () => {
    const notesPayload = [
      [
        ['note-11111111', ['note-11111111', '<p>第一条笔记内容</p>', null, null, '会议总结']],
        ['note-22222222', '架构备忘', '纯文本笔记内容'],
      ],
    ];
    const notes = parseNotesList(notesPayload);
    expect(notes).toHaveLength(2);
    expect(notes[0]).toMatchObject({
      id: 'note-11111111',
      title: '会议总结',
      isHtml: true,
    });
    expect(notes[1]).toMatchObject({
      id: 'note-22222222',
      title: '架构备忘',
      content: '纯文本笔记内容',
      isHtml: false,
    });

    const sourcePayload = [
      ['src-11111111', '设计文档'],
      [2],
      [2],
      [
        [
          [0, 20, ['123e4567-e89b-12d3-a456-426614174000', '第一段核心内容。']],
          [21, 45, ['第二段补充说明。']],
        ],
      ],
    ];
    const fullText = parseSourceFullText(sourcePayload);
    expect(fullText.title).toBe('设计文档');
    expect(fullText.content).toBe('第一段核心内容。\n\n第二段补充说明。');
  });

  it('handles malformed or empty responses safely without throwing', () => {
    expect(parseBatchExecuteResponse('')).toEqual([]);
    expect(parseBatchExecuteResponse(")]}'\nnot-json\n123")).toEqual([]);
    expect(parseNotebookSources(null)).toEqual({ notebookTitle: 'Gemini Notebook', sources: [] });
    expect(parseSourceFullText(null)).toEqual({ content: '' });
  });

  it('preserves repeated words, punctuation, numeric tokens, and joins inline runs per block', () => {
    const astPayload = [
      ['src-99999999', '00_项目总纲.md'],
      [2],
      [2],
      [
        [
          [0, 30, ['本文件是', ['橡桥电台 92.0'], '，完整收口 Oakbridge 、 Oakbridge 与 ', '92', '。']],
          [31, 111, ['--------------------------------------------------------------------------------']],
          [112, 140, ['Oakbridge', ' / ', 'Oakbridge', ' ，重复词与标点不丢失']],
        ],
      ],
    ];

    const parsed = parseSourceFullText(astPayload);
    expect(parsed.content).toBe(
      [
        '本文件是橡桥电台 92.0，完整收口 Oakbridge 、 Oakbridge 与 92。',
        '---',
        'Oakbridge / Oakbridge ，重复词与标点不丢失',
      ].join('\n\n'),
    );

    const sample = extractAstSample(astPayload, 2) as unknown[];
    expect(sample).toHaveLength(2);
    expect(JSON.stringify(sample)).toContain('--------------------------------------------------------------------------------'.slice(0, 24) + '…');
  });
});
