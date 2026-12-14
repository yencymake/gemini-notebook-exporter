import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const iconsDir = resolve(rootDir, 'public', 'icons');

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

function buildStandardSvg({ fullBleed }) {
  const pad = fullBleed ? 1 : 4;
  const size = 128 - pad * 2;
  const rx = 28;
  const strokePad = pad + 0.75;
  const strokeSize = 128 - strokePad * 2;
  const strokeRx = rx - 0.75;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128" fill="none">
  <defs>
    <!-- Gemini 蓝紫线性渐变底板 -->
    <linearGradient id="bgGrad" x1="10" y1="8" x2="118" y2="120" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3B82F6" />
      <stop offset="50%" stop-color="#4F46E5" />
      <stop offset="100%" stop-color="#6366F1" />
    </linearGradient>
  </defs>

  <!-- 圆角底板与细腻内描边 -->
  <rect x="${pad}" y="${pad}" width="${size}" height="${size}" rx="${rx}" fill="url(#bgGrad)" />
  <rect x="${strokePad}" y="${strokePad}" width="${strokeSize}" height="${strokeSize}" rx="${strokeRx}" stroke="#FFFFFF" stroke-opacity="0.24" stroke-width="1.5" />

  <!-- 方案 B：Notebook 同心弧线 + 居中导出箭头 -->
  <path d="M 23 67.5 A 41 41 0 0 1 105 67.5" stroke="#FFFFFF" stroke-width="10.5" stroke-linecap="round" />
  <path d="M 41 67.5 A 23 23 0 0 1 87 67.5" stroke="#C7D2FE" stroke-width="10.5" stroke-linecap="round" />
  <path d="M 64 64.5 L 64 99.5" stroke="#FFFFFF" stroke-width="10.5" stroke-linecap="round" />
  <path d="M 47 84.5 L 64 101.5 L 81 84.5" stroke="#FFFFFF" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round" />
</svg>`;
}

function build16pxSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128" fill="none">
  <defs>
    <linearGradient id="bg16" x1="10" y1="8" x2="118" y2="120" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3B82F6" />
      <stop offset="50%" stop-color="#4F46E5" />
      <stop offset="100%" stop-color="#6366F1" />
    </linearGradient>
  </defs>

  <!-- 满幅圆角底板 -->
  <rect x="0" y="0" width="128" height="128" rx="28" fill="url(#bg16)" />
  <rect x="1" y="1" width="126" height="126" rx="27" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="2" />

  <!-- 16px 专属加粗微调，确保小尺寸内外弧与箭头清晰分离 -->
  <path d="M 20 67 A 44 44 0 0 1 108 67" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" />
  <path d="M 40 67 A 24 24 0 0 1 88 67" stroke="#C7D2FE" stroke-width="12" stroke-linecap="round" />
  <path d="M 64 64 L 64 100" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" />
  <path d="M 45 84 L 64 103 L 83 84" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" />
</svg>`;
}

const TARGETS = [
  { name: 'icon-128.png', size: 128, scale: 4, svg: buildStandardSvg({ fullBleed: false }) },
  { name: 'icon-48.png', size: 48, scale: 4, svg: buildStandardSvg({ fullBleed: true }) },
  { name: 'icon-32.png', size: 32, scale: 4, svg: buildStandardSvg({ fullBleed: true }) },
  { name: 'icon-16.png', size: 16, scale: 4, svg: build16pxSvg() },
];

function renderWithBrowser(browserExe, tempDir, target) {
  const renderSize = target.size * target.scale;
  const htmlPath = join(tempDir, `${target.name}.html`);
  const rawPngPath = join(tempDir, `${target.name}.raw.png`);
  const profileDir = join(tempDir, `profile-${target.size}`);
  mkdirSync(profileDir, { recursive: true });

  const scaledSvg = target.svg
    .replace(/width="\d+"/, `width="${renderSize}"`)
    .replace(/height="\d+"/, `height="${renderSize}"`);

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  html, body {
    margin: 0;
    padding: 0;
    width: ${renderSize}px;
    height: ${renderSize}px;
    background: transparent !important;
    overflow: hidden;
  }
  svg {
    display: block;
    width: ${renderSize}px;
    height: ${renderSize}px;
  }
</style>
</head>
<body>${scaledSvg}</body>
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
      '--default-background-color=00000000',
      '--force-device-scale-factor=1',
      `--user-data-dir=${profileDir}`,
      `--window-size=${renderSize},${renderSize}`,
      `--screenshot=${rawPngPath}`,
      fileUrl,
    ],
    { stdio: 'pipe', timeout: 30000 }
  );

  return rawPngPath;
}

function finalizeWithPython(jobs) {
  const payload = JSON.stringify(jobs);
  const pyScript = `
import json, sys
from PIL import Image

jobs = json.loads(sys.argv[1])
for job in jobs:
    raw_path = job["rawPath"]
    out_path = job["outPath"]
    target_size = job["size"]
    with Image.open(raw_path) as im:
        im = im.convert("RGBA")
        w, h = im.size
        corners = [im.getpixel((0, 0))[3], im.getpixel((w - 1, 0))[3], im.getpixel((0, h - 1))[3], im.getpixel((w - 1, h - 1))[3]]
        if any(a != 0 for a in corners):
            raise RuntimeError(f"Non-transparent corners detected in {raw_path}: {corners}")
        if w != target_size or h != target_size:
            im = im.resize((target_size, target_size), Image.Resampling.LANCZOS)
        im.save(out_path, format="PNG", optimize=True)
        out_corners = [im.getpixel((0, 0))[3], im.getpixel((target_size - 1, 0))[3], im.getpixel((0, target_size - 1))[3], im.getpixel((target_size - 1, target_size - 1))[3]]
        print(f"[icons] wrote {out_path} ({im.size[0]}x{im.size[1]}, mode={im.mode}, corners_alpha={out_corners})")
`;
  execFileSync('python', ['-c', pyScript, payload], { stdio: 'inherit' });
}

function main() {
  mkdirSync(iconsDir, { recursive: true });
  const browserExe = findBrowserExecutable();
  const tempDir = mkdtempSync(join(tmpdir(), 'gne-icons-'));

  try {
    const jobs = TARGETS.map((target) => {
      const rawPath = renderWithBrowser(browserExe, tempDir, target);
      return {
        rawPath,
        outPath: resolve(iconsDir, target.name),
        size: target.size,
      };
    });
    finalizeWithPython(jobs);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

main();
