import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const outDir = resolve(rootDir, 'assets', 'store');

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error('No headless Chrome/Edge executable found. Set CHROME_PATH to chrome.exe or msedge.exe.');
}

function loadIconDataUrl(filename) {
  const buf = readFileSync(resolve(rootDir, 'public', 'icons', filename));
  return `data:image/png;base64,${buf.toString('base64')}`;
}

const DOWNLOAD_ICON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;
const SPINNER_ICON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9" opacity="0.25"/><path d="M21 12a9 9 0 0 0-9-9"/></svg>`;
const CHECK_ICON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
const DOC_ICON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`;
const GLOBE_ICON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`;

function checkboxSvg(checked, dark = false) {
  if (checked) {
    return `<span style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:4px;background:${dark ? '#818cf8' : '#4f46e5'};color:${dark ? '#0f172a' : '#ffffff'};flex-shrink:0;">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
    </span>`;
  }
  return `<span style="display:inline-block;width:18px;height:18px;border-radius:4px;border:1.8px solid ${dark ? '#6b7280' : '#9ca3af'};flex-shrink:0;"></span>`;
}

const COMMON_STYLES = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: "Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
    -webkit-font-smoothing: antialiased;
    overflow: hidden;
  }
  .gne-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    height: 28px;
    padding: 0 10px;
    border: 1px solid rgba(128, 128, 128, 0.30);
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
  }
  .gne-btn-exporting {
    border-color: rgba(99, 102, 241, 0.78);
    background-color: rgba(99, 102, 241, 0.12);
    background-image: linear-gradient(90deg, rgba(99, 102, 241, 0.28) 67%, transparent 67%);
    color: #312e81;
  }
  .gne-btn-success {
    border-color: rgba(34, 197, 94, 0.75);
    background-color: rgba(34, 197, 94, 0.16);
    color: #16a34a;
  }
`;

function buildScreenshot1({ icon48 }) {
  const sources = [
    { title: 'Attention Is All You Need (Notes)', meta: 'PDF · 14 pages', checked: true, icon: DOC_ICON_SVG },
    { title: 'Scaling Laws Summary', meta: 'Markdown · 3,400 words', checked: true, icon: DOC_ICON_SVG },
    { title: 'RAG Evaluation Benchmarks', meta: 'Web source · 2026', checked: true, icon: GLOBE_ICON_SVG },
    { title: 'Prompting Patterns', meta: 'Note · Draft', checked: false, icon: DOC_ICON_SVG },
  ];

  return `
  <div style="width:1280px;height:800px;background:linear-gradient(135deg,#eef2ff 0%,#f8fafc 48%,#e0e7ff 100%);padding:42px 56px 46px;display:flex;flex-direction:column;gap:26px;position:relative;">
    <div style="position:absolute;top:-120px;right:-80px;width:520px;height:520px;border-radius:50%;background:radial-gradient(circle,rgba(99,102,241,0.16),transparent 70%);pointer-events:none;"></div>

    <!-- Header -->
    <div style="text-align:center;position:relative;z-index:1;">
      <h1 style="font-size:36px;font-weight:750;letter-spacing:-0.025em;color:#0f172a;line-height:1.18;">Export NotebookLM Sources in One Click</h1>
      <p style="margin-top:8px;font-size:17px;color:#475569;font-weight:450;">Native download button embedded right beside &ldquo;Select all&rdquo; — zero clutter, light &amp; dark ready</p>
    </div>

    <!-- Browser Window -->
    <div style="flex:1;background:#ffffff;border-radius:16px;border:1px solid #cbd5e1;box-shadow:0 24px 60px rgba(15,23,42,0.12),0 4px 16px rgba(15,23,42,0.05);display:flex;flex-direction:column;overflow:hidden;position:relative;z-index:1;">
      <!-- Chrome Top Bar -->
      <div style="height:44px;background:#f1f3f4;border-bottom:1px solid #e2e8f0;padding:0 16px;display:flex;align-items:center;justify-content:space-between;gap:16px;">
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="width:11px;height:11px;border-radius:50%;background:#ef4444;opacity:0.85;"></span>
          <span style="width:11px;height:11px;border-radius:50%;background:#f59e0b;opacity:0.85;"></span>
          <span style="width:11px;height:11px;border-radius:50%;background:#22c55e;opacity:0.85;"></span>
        </div>
        <div style="flex:1;max-width:560px;height:28px;background:#ffffff;border:1px solid #dadce0;border-radius:999px;display:flex;align-items:center;padding:0 14px;gap:8px;font-size:12.5px;color:#475569;">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          <span>notebooklm.google.com/notebook/ai-research-notes</span>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:28px;height:28px;border-radius:7px;background:rgba(79,70,229,0.12);border:1px solid rgba(79,70,229,0.32);display:flex;align-items:center;justify-content:center;">
            <img src="${icon48}" width="18" height="18" style="border-radius:4px;display:block;" />
          </div>
          <div style="width:24px;height:24px;border-radius:50%;background:#e2e8f0;"></div>
        </div>
      </div>

      <!-- NotebookLM App Header -->
      <div style="height:54px;background:#ffffff;border-bottom:1px solid #eef2f6;padding:0 22px;display:flex;align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:12px;">
          <div style="width:30px;height:30px;border-radius:9px;background:#eef2ff;color:#4f46e5;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:15px;">N</div>
          <span style="font-size:17px;font-weight:600;color:#1e293b;">AI Research Notes</span>
          <span style="font-size:12px;color:#64748b;background:#f1f5f9;padding:3px 9px;border-radius:999px;">4 sources</span>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:12.5px;font-weight:500;color:#475569;padding:6px 14px;border-radius:999px;border:1px solid #e2e8f0;">Share</span>
          <span style="font-size:12.5px;font-weight:500;color:#475569;padding:6px 14px;border-radius:999px;border:1px solid #e2e8f0;">Settings</span>
        </div>
      </div>

      <!-- Body Split -->
      <div style="flex:1;display:flex;min-height:0;background:#f8fafc;">
        <!-- Left Sources Sidebar -->
        <div style="width:360px;background:#ffffff;border-right:1px solid #e2e8f0;padding:18px 18px 20px;display:flex;flex-direction:column;gap:14px;position:relative;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:15px;font-weight:650;color:#1e293b;">Sources</span>
            <span style="font-size:12.5px;font-weight:500;color:#4f46e5;background:#eef2ff;padding:5px 12px;border-radius:999px;">+ Add</span>
          </div>

          <!-- Select all row WITH injected button -->
          <div style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;position:relative;">
            <span style="font-size:13px;font-weight:500;color:#334155;">Select all sources</span>
            <div style="display:flex;align-items:center;gap:8px;">
              <div style="position:relative;display:inline-flex;align-items:center;">
                <span class="gne-btn" style="color:#1e293b;background:#ffffff;border-color:#6366f1;box-shadow:0 0 0 4px rgba(99,102,241,0.16);">
                  ${DOWNLOAD_ICON_SVG}
                  <span style="font-size:11.5px;font-variant-numeric:tabular-nums;">3</span>
                </span>
                <!-- Callout Pill -->
                <div style="position:absolute;left:50%;top:38px;transform:translateX(-50%);background:#4f46e5;color:#ffffff;font-size:11.5px;font-weight:600;padding:5px 10px;border-radius:8px;white-space:nowrap;box-shadow:0 8px 20px rgba(79,70,229,0.28);z-index:5;">
                  <span style="position:absolute;top:-5px;left:50%;transform:translateX(-50%) rotate(45deg);width:9px;height:9px;background:#4f46e5;"></span>
                  Embedded right here
                </div>
              </div>
              ${checkboxSvg(true, false)}
            </div>
          </div>

          <!-- Source List -->
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:16px;">
            ${sources
              .map(
                (s) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 12px;border-radius:10px;background:${s.checked ? '#f8faff' : '#ffffff'};border:1px solid ${s.checked ? '#c7d2fe' : '#e2e8f0'};">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  <span style="color:${s.checked ? '#4f46e5' : '#64748b'};display:inline-flex;flex-shrink:0;">${s.icon}</span>
                  <div style="min-width:0;">
                    <div style="font-size:13.5px;font-weight:550;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s.title}</div>
                    <div style="font-size:11.5px;color:#64748b;margin-top:2px;">${s.meta}</div>
                  </div>
                </div>
                ${checkboxSvg(s.checked, false)}
              </div>`,
              )
              .join('')}
          </div>
        </div>

        <!-- Right Chat / Workspace Area -->
        <div style="flex:1;padding:28px 38px;display:flex;flex-direction:column;justify-content:space-between;background:#f8fafc;">
          <div style="max-width:680px;display:flex;flex-direction:column;gap:18px;">
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="font-size:12px;font-weight:600;color:#4f46e5;background:#e0e7ff;padding:4px 10px;border-radius:999px;">Notebook Overview</span>
              <span style="font-size:12.5px;color:#64748b;">3 of 4 sources selected for export</span>
            </div>
            <h2 style="font-size:24px;font-weight:700;color:#0f172a;letter-spacing:-0.015em;">Transformer Architecture &amp; Retrieval Systems</h2>
            <p style="font-size:14.5px;line-height:1.65;color:#334155;">
              Your selected sources synthesize multi-head self-attention mechanics, compute-optimal scaling exponents across model sizes, and quantitative retrieval benchmarks for grounded generation pipelines.
            </p>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:6px;">
              <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:14px;">
                <div style="font-size:12px;color:#64748b;">Single Selection</div>
                <div style="font-size:14px;font-weight:650;color:#0f172a;margin-top:4px;">Direct .md download</div>
              </div>
              <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:14px;">
                <div style="font-size:12px;color:#64748b;">Multi Selection</div>
                <div style="font-size:14px;font-weight:650;color:#0f172a;margin-top:4px;">Dated .zip archive</div>
              </div>
              <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:14px;">
                <div style="font-size:12px;color:#64748b;">Extraction</div>
                <div style="font-size:14px;font-weight:650;color:#0f172a;margin-top:4px;">100% local &amp; fast</div>
              </div>
            </div>
          </div>

          <div style="height:48px;background:#ffffff;border:1px solid #cbd5e1;border-radius:999px;padding:0 18px;display:flex;align-items:center;justify-content:space-between;color:#94a3b8;font-size:13.5px;">
            <span>Ask anything about your selected sources...</span>
            <span style="width:30px;height:30px;border-radius:50%;background:#4f46e5;color:#ffffff;display:inline-flex;align-items:center;justify-content:center;font-size:14px;">&rarr;</span>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

function buildScreenshot2() {
  const zipEntries = [
    { name: '01_Attention_Is_All_You_Need_Notes.md', size: '4.2 KB' },
    { name: '02_Scaling_Laws_Summary.md', size: '3.8 KB' },
    { name: '03_RAG_Evaluation_Benchmarks.md', size: '5.1 KB' },
  ];

  return `
  <div style="width:1280px;height:800px;background:linear-gradient(135deg,#f8fafc 0%,#eef2ff 52%,#e2e8f0 100%);padding:42px 56px 46px;display:flex;flex-direction:column;gap:28px;position:relative;">
    <div style="text-align:center;">
      <h1 style="font-size:36px;font-weight:750;letter-spacing:-0.025em;color:#0f172a;line-height:1.18;">Clean Markdown Output &amp; Batch ZIP Packaging</h1>
      <p style="margin-top:8px;font-size:17px;color:#475569;">Preserves headings, GFM tables, lists, and code blocks — export 1 .md or pack 2+ into a dated .zip</p>
    </div>

    <div style="flex:1;display:grid;grid-template-columns:440px 1fr;gap:24px;min-height:0;">
      <!-- Left Column: Export States + ZIP Archive -->
      <div style="display:flex;flex-direction:column;gap:20px;">
        <!-- States Card -->
        <div style="background:#ffffff;border:1px solid #cbd5e1;border-radius:16px;padding:22px;box-shadow:0 16px 40px rgba(15,23,42,0.07);display:flex;flex-direction:column;gap:16px;">
          <div style="font-size:13px;font-weight:650;text-transform:uppercase;letter-spacing:0.06em;color:#6366f1;">Instant Export Feedback</div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;">
            <span style="font-size:13.5px;color:#334155;font-weight:500;">1. Ready to export</span>
            <span class="gne-btn" style="color:#0f172a;background:#ffffff;">${DOWNLOAD_ICON_SVG}<span>3</span></span>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;">
            <span style="font-size:13.5px;color:#334155;font-weight:500;">2. Fetching silently</span>
            <span class="gne-btn gne-btn-exporting">${SPINNER_ICON_SVG}<span>2/3</span></span>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;">
            <span style="font-size:13.5px;color:#334155;font-weight:500;">3. Download complete</span>
            <span class="gne-btn gne-btn-success">${CHECK_ICON_SVG}</span>
          </div>
        </div>

        <!-- ZIP Package Card -->
        <div style="flex:1;background:#ffffff;border:1px solid #cbd5e1;border-radius:16px;padding:22px;box-shadow:0 16px 40px rgba(15,23,42,0.07);display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <div style="display:flex;align-items:center;gap:10px;">
                <span style="width:36px;height:36px;border-radius:10px;background:#eef2ff;color:#4f46e5;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;">ZIP</span>
                <div>
                  <div style="font-size:14.5px;font-weight:650;color:#0f172a;">AI_Research_Notes_20261215.zip</div>
                  <div style="font-size:12px;color:#64748b;">3 Markdown files · 13.1 KB</div>
                </div>
              </div>
            </div>
            <div style="margin-top:16px;display:flex;flex-direction:column;gap:8px;">
              ${zipEntries
                .map(
                  (f) => `
                <div style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:9px;background:#f8fafc;border:1px solid #e2e8f0;font-size:12.5px;">
                  <span style="color:#1e293b;font-family:Consolas,ui-monospace,monospace;">${f.name}</span>
                  <span style="color:#64748b;font-variant-numeric:tabular-nums;">${f.size}</span>
                </div>`,
                )
                .join('')}
            </div>
          </div>
          <div style="margin-top:12px;font-size:12.5px;color:#64748b;">Toggle off &ldquo;ZIP multiple files&rdquo; in popup anytime for individual downloads.</div>
        </div>
      </div>

      <!-- Right Column: Dark Code Preview -->
      <div style="background:#0f172a;border:1px solid #1e293b;border-radius:16px;box-shadow:0 24px 60px rgba(15,23,42,0.22);display:flex;flex-direction:column;overflow:hidden;">
        <div style="height:46px;background:#1e293b;border-bottom:1px solid #334155;padding:0 18px;display:flex;align-items:center;justify-content:space-between;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="width:10px;height:10px;border-radius:50%;background:#ef4444;"></span>
            <span style="width:10px;height:10px;border-radius:50%;background:#f59e0b;"></span>
            <span style="width:10px;height:10px;border-radius:50%;background:#22c55e;"></span>
            <span style="margin-left:10px;font-size:13px;color:#cbd5e1;font-family:Consolas,ui-monospace,monospace;">01_Attention_Is_All_You_Need_Notes.md</span>
          </div>
          <span style="font-size:11.5px;font-weight:600;color:#a5b4fc;background:rgba(99,102,241,0.18);padding:3px 10px;border-radius:999px;">GFM Markdown</span>
        </div>
        <pre style="flex:1;padding:24px 26px;font-family:Consolas,'Cascadia Code',ui-monospace,monospace;font-size:14px;line-height:1.68;color:#e2e8f0;white-space:pre-wrap;overflow:hidden;"><span style="color:#818cf8;font-weight:700;"># Attention Is All You Need</span>

<span style="color:#94a3b8;">## Key Architectural Takeaways</span>

<span style="color:#38bdf8;">-</span> Replaces recurrence with <span style="color:#fbbf24;font-weight:600;">**multi-head self-attention**</span>.
<span style="color:#38bdf8;">-</span> Uses <span style="color:#a5f3fc;">\`scaled dot-product\`</span> attention to model global context in O(1) path length.

<span style="color:#94a3b8;">## Complexity Comparison</span>

| Layer Type     | Complexity / Layer | Max Path Length |
| -------------- | ------------------ | --------------- |
| Self-Attention | O(n^2 * d)         | O(1)            |
| Recurrent      | O(n * d^2)         | O(n)            |

<span style="color:#34d399;">\`\`\`python</span>
<span style="color:#c084fc;">def</span> <span style="color:#60a5fa;">scaled_dot_product</span>(q, k, v):
    scores = (q @ k.T) / (k.shape[-1] ** 0.5)
    <span style="color:#c084fc;">return</span> softmax(scores) @ v
<span style="color:#34d399;">\`\`\`</span></pre>
      </div>
    </div>
  </div>`;
}

function buildScreenshot3({ icon48 }) {
  const sources = [
    { title: 'Attention Is All You Need (Notes)', meta: 'PDF · Selected', icon: DOC_ICON_SVG },
    { title: 'Scaling Laws Summary', meta: 'Markdown · Selected', icon: DOC_ICON_SVG },
    { title: 'RAG Evaluation Benchmarks', meta: 'Web · Selected', icon: GLOBE_ICON_SVG },
    { title: 'Prompting Patterns', meta: 'Note · Selected', icon: DOC_ICON_SVG },
  ];

  return `
  <div style="width:1280px;height:800px;background:linear-gradient(135deg,#0b1021 0%,#121933 55%,#191d42 100%);padding:42px 56px 46px;display:flex;flex-direction:column;gap:28px;position:relative;color:#f8fafc;">
    <div style="position:absolute;top:-120px;left:50%;transform:translateX(-50%);width:680px;height:360px;border-radius:50%;background:radial-gradient(circle,rgba(99,102,241,0.22),transparent 70%);pointer-events:none;"></div>

    <div style="text-align:center;position:relative;z-index:1;">
      <h1 style="font-size:36px;font-weight:750;letter-spacing:-0.025em;color:#ffffff;line-height:1.18;">Dark Mode Native · Minimal &amp; Private</h1>
      <p style="margin-top:8px;font-size:17px;color:#94a3b8;">Adapts automatically to system theme — 17 languages, 100% local processing</p>
    </div>

    <div style="flex:1;display:grid;grid-template-columns:1.15fr 0.85fr;gap:26px;min-height:0;position:relative;z-index:1;">
      <!-- Left: Dark Theme Sources Panel -->
      <div style="background:#1e1f22;border:1px solid #33363d;border-radius:16px;padding:24px;box-shadow:0 24px 60px rgba(0,0,0,0.42);display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:16px;font-weight:650;color:#f3f4f6;">Sources</span>
            <span style="font-size:12px;color:#9ca3af;background:#2b2d31;padding:3px 9px;border-radius:999px;">Dark Theme</span>
          </div>
          <span style="font-size:12.5px;color:#a5b4fc;background:rgba(99,102,241,0.16);padding:5px 12px;border-radius:999px;">+ Add</span>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-radius:10px;background:#27292e;border:1px solid #383b42;">
          <span style="font-size:13.5px;font-weight:500;color:#e5e7eb;">Select all sources</span>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="gne-btn" style="color:#f3f4f6;background:rgba(99,102,241,0.18);border-color:rgba(129,140,248,0.65);">
              ${DOWNLOAD_ICON_SVG}
              <span style="font-size:11.5px;font-variant-numeric:tabular-nums;">4</span>
            </span>
            ${checkboxSvg(true, true)}
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;margin-top:4px;">
          ${sources
            .map(
              (s) => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:13px 14px;border-radius:10px;background:#25272c;border:1px solid #34373e;">
              <div style="display:flex;align-items:center;gap:11px;min-width:0;">
                <span style="color:#a5b4fc;display:inline-flex;flex-shrink:0;">${s.icon}</span>
                <div style="min-width:0;">
                  <div style="font-size:14px;font-weight:550;color:#f3f4f6;">${s.title}</div>
                  <div style="font-size:12px;color:#9ca3af;margin-top:2px;">${s.meta}</div>
                </div>
              </div>
              ${checkboxSvg(true, true)}
            </div>`,
            )
            .join('')}
        </div>
      </div>

      <!-- Right: Chrome Dark Toolbar + Real 236px Popup + Feature Pills -->
      <div style="display:flex;flex-direction:column;justify-content:space-between;gap:20px;">
        <div style="background:#18191c;border:1px solid #33363d;border-radius:16px;padding:24px;box-shadow:0 24px 60px rgba(0,0,0,0.42);display:flex;flex-direction:column;align-items:flex-end;gap:14px;">
          <!-- Dark Chrome Toolbar Strip -->
          <div style="width:100%;height:42px;background:#202124;border:1px solid #3c4043;border-radius:10px;padding:0 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div style="flex:1;height:26px;background:#2b2d30;border-radius:999px;padding:0 12px;display:flex;align-items:center;font-size:12px;color:#9aa0a6;">
              notebooklm.google.com
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <div style="width:28px;height:28px;border-radius:7px;background:rgba(99,102,241,0.22);border:1px solid rgba(129,140,248,0.55);display:flex;align-items:center;justify-content:center;">
                <img src="${icon48}" width="18" height="18" style="border-radius:4px;display:block;" />
              </div>
              <span style="width:4px;height:4px;border-radius:50%;background:#9aa0a6;box-shadow:0 -6px 0 #9aa0a6, 0 6px 0 #9aa0a6;margin:0 4px;"></span>
            </div>
          </div>

          <!-- Exact Popup Card (scaled cleanly 1.35x for showcase readability while keeping exact proportions) -->
          <div style="width:316px;background:#1e1f22;border:1px solid #3c4043;border-radius:12px;box-shadow:0 20px 44px rgba(0,0,0,0.55);padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div style="display:flex;align-items:center;gap:10px;">
              <img src="${icon48}" width="28" height="28" style="border-radius:6px;display:block;" />
              <span style="font-size:16px;font-weight:550;color:#f3f4f6;">ZIP multiple files</span>
            </div>
            <div style="width:44px;height:24px;border-radius:999px;background:#6366f1;position:relative;flex-shrink:0;">
              <span style="position:absolute;top:2.5px;right:2.5px;width:19px;height:19px;border-radius:50%;background:#ffffff;box-shadow:0 1px 3px rgba(0,0,0,0.3);"></span>
            </div>
          </div>
          <div style="width:100%;font-size:13px;color:#94a3b8;text-align:right;">Single-row popup toggle — takes effect immediately</div>
        </div>

        <!-- 3 Minimal Feature Badges -->
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;">
          <div style="background:rgba(255,255,255,0.05);border:1px solid rgba(165,180,252,0.18);border-radius:14px;padding:18px 14px;">
            <div style="font-size:20px;font-weight:750;color:#ffffff;">17</div>
            <div style="font-size:13px;font-weight:600;color:#c7d2fe;margin-top:4px;">Languages</div>
            <div style="font-size:12px;color:#94a3b8;margin-top:4px;">Native Chrome i18n</div>
          </div>
          <div style="background:rgba(255,255,255,0.05);border:1px solid rgba(165,180,252,0.18);border-radius:14px;padding:18px 14px;">
            <div style="font-size:20px;font-weight:750;color:#ffffff;">100%</div>
            <div style="font-size:13px;font-weight:600;color:#c7d2fe;margin-top:4px;">Local</div>
            <div style="font-size:12px;color:#94a3b8;margin-top:4px;">In-browser export</div>
          </div>
          <div style="background:rgba(255,255,255,0.05);border:1px solid rgba(165,180,252,0.18);border-radius:14px;padding:18px 14px;">
            <div style="font-size:20px;font-weight:750;color:#ffffff;">Zero</div>
            <div style="font-size:13px;font-weight:600;color:#c7d2fe;margin-top:4px;">Tracking</div>
            <div style="font-size:12px;color:#94a3b8;margin-top:4px;">No external servers</div>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

function buildPromoSmall({ icon128 }) {
  return `
  <div style="width:440px;height:280px;background:linear-gradient(135deg,#0f172a 0%,#1e1b4b 55%,#312e81 100%);padding:28px;display:flex;flex-direction:column;justify-content:space-between;position:relative;color:#ffffff;">
    <div style="position:absolute;top:-50px;right:-40px;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,rgba(99,102,241,0.42),transparent 70%);pointer-events:none;"></div>

    <div style="display:flex;align-items:center;gap:18px;position:relative;z-index:1;">
      <img src="${icon128}" width="72" height="72" style="border-radius:16px;box-shadow:0 12px 28px rgba(0,0,0,0.38);flex-shrink:0;display:block;" />
      <div>
        <div style="font-size:24px;font-weight:780;letter-spacing:-0.02em;line-height:1.15;color:#ffffff;">Notebook Exporter</div>
        <div style="font-size:17px;font-weight:600;color:#c7d2fe;margin-top:4px;">for NotebookLM</div>
      </div>
    </div>

    <div style="position:relative;z-index:1;display:flex;flex-direction:column;gap:12px;">
      <p style="font-size:14px;color:#e2e8f0;line-height:1.45;">Export selected sidebar sources cleanly to Markdown or ZIP.</p>
      <div>
        <span style="display:inline-flex;align-items:center;padding:6px 13px;border-radius:999px;background:rgba(255,255,255,0.12);border:1px solid rgba(199,210,254,0.28);font-size:12.5px;font-weight:600;color:#f8fafc;">
          Markdown &middot; ZIP &middot; 100% Local
        </span>
      </div>
    </div>
  </div>`;
}

function buildPromoMarquee({ icon128 }) {
  return `
  <div style="width:1400px;height:560px;background:linear-gradient(135deg,#0b1021 0%,#161c3a 50%,#1e1b4b 100%);padding:56px 72px;display:flex;align-items:center;justify-content:space-between;gap:56px;position:relative;color:#ffffff;">
    <div style="position:absolute;top:-120px;left:180px;width:540px;height:540px;border-radius:50%;background:radial-gradient(circle,rgba(79,70,229,0.28),transparent 70%);pointer-events:none;"></div>

    <!-- Left Brand Copy -->
    <div style="width:560px;display:flex;flex-direction:column;gap:22px;position:relative;z-index:1;">
      <img src="${icon128}" width="76" height="76" style="border-radius:18px;box-shadow:0 16px 36px rgba(0,0,0,0.42);display:block;" />
      <div>
        <h1 style="font-size:44px;font-weight:800;letter-spacing:-0.025em;line-height:1.12;color:#ffffff;">Notebook Exporter<br/>for NotebookLM</h1>
        <p style="margin-top:14px;font-size:19px;line-height:1.5;color:#cbd5e1;">Export selected sources from the left sidebar directly to clean Markdown or a bundled ZIP archive.</p>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <span style="padding:7px 14px;border-radius:999px;background:rgba(99,102,241,0.22);border:1px solid rgba(165,180,252,0.35);font-size:13.5px;font-weight:600;color:#e0e7ff;">Manifest V3</span>
        <span style="padding:7px 14px;border-radius:999px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);font-size:13.5px;font-weight:600;color:#f1f5f9;">17 Languages</span>
        <span style="padding:7px 14px;border-radius:999px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);font-size:13.5px;font-weight:600;color:#f1f5f9;">Zero Tracking</span>
      </div>
    </div>

    <!-- Right Layered Preview Cards -->
    <div style="flex:1;height:444px;position:relative;z-index:1;">
      <!-- Back Card: Sources Sidebar -->
      <div style="position:absolute;top:0;left:0;width:350px;background:#ffffff;border-radius:16px;padding:18px;box-shadow:0 24px 60px rgba(0,0,0,0.45);color:#0f172a;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
          <span style="font-size:14.5px;font-weight:700;">Sources</span>
          <div style="display:flex;align-items:center;gap:7px;">
            <span class="gne-btn" style="color:#0f172a;background:#eef2ff;border-color:#6366f1;">
              ${DOWNLOAD_ICON_SVG}<span>3</span>
            </span>
            ${checkboxSvg(true, false)}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <div style="padding:9px 11px;border-radius:9px;background:#f8faff;border:1px solid #c7d2fe;font-size:13px;font-weight:550;display:flex;justify-content:space-between;align-items:center;">
            <span>Attention Is All You Need</span>${checkboxSvg(true, false)}
          </div>
          <div style="padding:9px 11px;border-radius:9px;background:#f8faff;border:1px solid #c7d2fe;font-size:13px;font-weight:550;display:flex;justify-content:space-between;align-items:center;">
            <span>Scaling Laws Summary</span>${checkboxSvg(true, false)}
          </div>
          <div style="padding:9px 11px;border-radius:9px;background:#f8faff;border:1px solid #c7d2fe;font-size:13px;font-weight:550;display:flex;justify-content:space-between;align-items:center;">
            <span>RAG Benchmarks</span>${checkboxSvg(true, false)}
          </div>
        </div>
      </div>

      <!-- Front Card: Clean Markdown -->
      <div style="position:absolute;bottom:0;right:0;width:430px;background:#0f172a;border:1px solid #334155;border-radius:16px;box-shadow:0 28px 70px rgba(0,0,0,0.55);overflow:hidden;">
        <div style="height:38px;background:#1e293b;border-bottom:1px solid #334155;padding:0 14px;display:flex;align-items:center;justify-content:space-between;">
          <span style="font-size:12px;color:#cbd5e1;font-family:Consolas,ui-monospace,monospace;">Scaling_Laws_Summary.md</span>
          <span style="font-size:11px;font-weight:600;color:#a5b4fc;background:rgba(99,102,241,0.2);padding:2px 8px;border-radius:999px;">Markdown</span>
        </div>
        <pre style="padding:16px 18px;font-family:Consolas,ui-monospace,monospace;font-size:12.5px;line-height:1.6;color:#e2e8f0;white-space:pre-wrap;"><span style="color:#818cf8;font-weight:700;"># Scaling Laws Summary</span>

<span style="color:#38bdf8;">-</span> Loss scales as a <span style="color:#fbbf24;">**power law**</span> with compute.
<span style="color:#38bdf8;">-</span> Optimal tokens: <span style="color:#a5f3fc;">\`~20x parameters\`</span>.

| Regime   | Params | Tokens |
| -------- | ------ | ------ |
| Baseline | 7B     | 140B   |
| Extended | 70B    | 1.4T   |</pre>
      </div>
    </div>
  </div>`;
}

function renderAsset(browserExe, tempDir, asset) {
  const scale = asset.scale ?? 2;
  const renderW = asset.width * scale;
  const renderH = asset.height * scale;
  const htmlPath = join(tempDir, `${asset.name}.html`);
  const rawPngPath = join(tempDir, `${asset.name}.raw.png`);
  const profileDir = join(tempDir, `profile-${asset.name}`);
  mkdirSync(profileDir, { recursive: true });

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  ${COMMON_STYLES}
  html, body {
    width: ${renderW}px;
    height: ${renderH}px;
    margin: 0;
    padding: 0;
    overflow: hidden;
    background: #0f172a;
  }
  .stage {
    width: ${asset.width}px;
    height: ${asset.height}px;
    transform: scale(${scale});
    transform-origin: top left;
  }
</style>
</head>
<body>
  <div class="stage">${asset.html}</div>
</body>
</html>`;

  writeFileSync(htmlPath, html, 'utf8');
  const fileUrl = `file:///${htmlPath.replace(/\\/g, '/')}`;

  execFileSync(
    browserExe,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--force-device-scale-factor=1',
      `--user-data-dir=${profileDir}`,
      `--window-size=${renderW},${renderH}`,
      `--screenshot=${rawPngPath}`,
      fileUrl,
    ],
    { stdio: 'pipe', timeout: 45000 },
  );

  return {
    rawPath: rawPngPath,
    outPath: resolve(outDir, asset.name),
    width: asset.width,
    height: asset.height,
  };
}

function finalizeWithPython(jobs) {
  const payload = JSON.stringify(jobs);
  const pyScript = `
import json, sys
from PIL import Image

jobs = json.loads(sys.argv[1])
for job in jobs:
    with Image.open(job["rawPath"]) as im:
        w, h = job["width"], job["height"]
        if im.size != (w, h):
            im = im.resize((w, h), Image.Resampling.LANCZOS)
        # Chrome Web Store 要求截图与宣传图禁止包含 Alpha 透明通道
        im = im.convert("RGB")
        im.save(job["outPath"], format="PNG", optimize=True)
        print(f"[store-assets] wrote {job['outPath']} ({im.size[0]}x{im.size[1]}, mode={im.mode})")
`;
  execFileSync('python', ['-c', pyScript, payload], { stdio: 'inherit' });
}

function main() {
  mkdirSync(outDir, { recursive: true });
  const browserExe = findBrowserExecutable();
  const icon128 = loadIconDataUrl('icon-128.png');
  const icon48 = loadIconDataUrl('icon-48.png');

  const assets = [
    { name: 'screenshot-1-sidebar-export.png', width: 1280, height: 800, scale: 2, html: buildScreenshot1({ icon48 }) },
    { name: 'screenshot-2-markdown-zip.png', width: 1280, height: 800, scale: 2, html: buildScreenshot2() },
    { name: 'screenshot-3-dark-popup.png', width: 1280, height: 800, scale: 2, html: buildScreenshot3({ icon48 }) },
    { name: 'promo-small-440x280.png', width: 440, height: 280, scale: 2, html: buildPromoSmall({ icon128 }) },
    { name: 'promo-marquee-1400x560.png', width: 1400, height: 560, scale: 2, html: buildPromoMarquee({ icon128 }) },
  ];

  const tempDir = mkdtempSync(join(tmpdir(), 'gne-store-assets-'));
  try {
    const jobs = assets.map((asset) => renderAsset(browserExe, tempDir, asset));
    finalizeWithPython(jobs);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

main();
