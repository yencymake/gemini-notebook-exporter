import { describe, expect, it } from 'vitest';
import { formatDocumentMarkdown } from '../src/core/markdown';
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

  it('renders real hizoJc AST headings, bold, inline code, lists, HR, and GFM tables into Markdown', () => {
    const codeFlag = [null, null, null, null, null, null, null, true];
    const boldCodeFlag = [true, null, null, null, null, null, null, true];
    const italicFlag = [null, true];
    const strikeFlag = [null, null, null, true];

    const realAstPayload = [
      ['src-real-19', '19_交接指南.md'],
      [2],
      [2],
      [
        [
          // H1 (typeCode 8)
          [0, 20, [[[0, 20, ['19. 橡桥电台 92.0']]], [null, 8]]],
          // Paragraph with bold, italic, strike, and inline code
          [
            20,
            80,
            [
              [
                [20, 25, ['定位说明：', [true]]],
                [25, 32, [' 本文件面向 ']],
                [32, 43, ['Antigravity', [true]]],
                [43, 47, [' 与 ']],
                [47, 54, ['<title>', codeFlag]],
                [54, 62, [' 斜体 ', italicFlag]],
                [62, 70, ['已废弃', strikeFlag]],
              ],
            ],
          ],
          // HR
          [80, 110, [[[80, 110, ['\n-------------------------']]]]],
          // H2 (typeCode 9) and H3 (typeCode 10)
          [110, 130, [[[110, 130, ['一、架构与命名']]], [null, 9]]],
          [130, 145, [[[130, 145, ['子章节']]], [null, 10]]],
          // Unordered list with bold+code merged runs and nested indent
          [
            145,
            210,
            [
              [
                [145, 154, ['手机桌面显示短名（', [true]]],
                [154, 162, ['app.json', boldCodeFlag]],
                [162, 165, [' / ', [true]]],
                [165, 175, ['Info.plist', boldCodeFlag]],
                [175, 177, ['）：', [true]]],
                [177, 187, [' 英文 ']],
                [187, 196, ['Oakbridge', codeFlag]],
              ],
              [null, 1],
              null,
              [null, null, 0, { '101': '•', '102': 1, '103': 1 }],
            ],
          ],
          [
            210,
            230,
            [
              [[210, 230, ['嵌套子项说明']]],
              [null, 1],
              null,
              [null, null, 1, { '101': '•', '102': 1, '103': 1 }],
            ],
          ],
          // Table block (block[2] == null, block[4] = [rows, cols, rowsArray])
          [
            230,
            300,
            null,
            null,
            [
              2,
              2,
              [
                [
                  230,
                  260,
                  [
                    [230, 240, [[230, 240, [[[230, 240, ['模块', [true]]]]]]]],
                    [240, 260, [[240, 260, [[[240, 260, ['目录']]]]]]],
                  ],
                ],
                [
                  260,
                  300,
                  [
                    [260, 280, [[260, 280, [[[260, 280, ['领域核', [true]]]]]]]],
                    [280, 300, [[280, 300, [[[280, 300, ['packages/core', codeFlag]]]]]]],
                  ],
                ],
              ],
            ],
          ],
          // Ordered list items with nested bullet child (CommonMark 4-space indent)
          [
            300,
            320,
            [
              [[300, 320, ['准备环境']]],
              [null, 1],
              null,
              [null, null, 0, { '101': '1.', '102': 2, '103': 1 }],
            ],
          ],
          [
            320,
            335,
            [
              [[320, 335, ['安装 Node 22']]],
              [null, 1],
              null,
              [null, null, 1, { '101': '•', '102': 1, '103': 1 }],
            ],
          ],
          [
            335,
            350,
            [
              [[335, 350, ['安装依赖']]],
              [null, 1],
              null,
              [null, null, 0, { '101': '2.', '102': 2, '103': 2 }],
            ],
          ],
        ],
      ],
    ];

    const parsed = parseSourceFullText(realAstPayload);
    expect(parsed.isMarkdown).toBe(true);
    expect(parsed.content).toBe(
      [
        '# 19. 橡桥电台 92.0',
        '',
        '**定位说明：** 本文件面向 **Antigravity** 与 `<title>` *斜体* ~~已废弃~~',
        '',
        '---',
        '',
        '## 一、架构与命名',
        '',
        '### 子章节',
        '',
        '- **手机桌面显示短名（`app.json` / `Info.plist`）：** 英文 `Oakbridge`',
        '  - 嵌套子项说明',
        '',
        '| **模块** | 目录 |',
        '| --- | --- |',
        '| **领域核** | `packages/core` |',
        '',
        '1. 准备环境',
        '    - 安装 Node 22',
        '2. 安装依赖',
      ].join('\n'),
    );

    // Ensure formatDocumentMarkdown does not inject a duplicate H1 when AST already provides '# ...'
    const formatted = formatDocumentMarkdown(
      {
        title: '19_交接指南.md',
        markdown: parsed.content,
      },
      false,
    );
    expect(formatted.startsWith('# 19. 橡桥电台 92.0\n')).toBe(true);
    expect(formatted).not.toContain('# 19_交接指南.md');
  });
});
