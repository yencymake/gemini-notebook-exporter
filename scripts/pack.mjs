import JSZip from 'jszip';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const distDir = resolve(rootDir, 'dist');
const releaseDir = resolve(rootDir, 'release');

const EXPECTED_LOCALES = [
  'ar',
  'de',
  'en',
  'es',
  'fr',
  'hi',
  'id',
  'it',
  'ja',
  'ko',
  'pt_BR',
  'ru',
  'th',
  'tr',
  'vi',
  'zh_CN',
  'zh_TW',
];

function collectFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`[pack] ${message}`);
  }
}

function validateDist(expectedVersion) {
  const manifestPath = resolve(distDir, 'manifest.json');
  assert(existsSync(manifestPath), 'Missing dist/manifest.json');

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert(
    manifest.version === expectedVersion,
    `Version mismatch: dist/manifest.json (${manifest.version}) !== package.json (${expectedVersion})`,
  );

  for (const size of ['16', '32', '48', '128']) {
    const iconRel = manifest.icons?.[size];
    assert(iconRel, `Missing manifest.icons["${size}"]`);
    assert(existsSync(resolve(distDir, iconRel)), `Missing icon file: dist/${iconRel}`);

    const actionIconRel = manifest.action?.default_icon?.[size];
    assert(actionIconRel, `Missing manifest.action.default_icon["${size}"]`);
    assert(existsSync(resolve(distDir, actionIconRel)), `Missing action icon file: dist/${actionIconRel}`);
  }

  for (const locale of EXPECTED_LOCALES) {
    const msgPath = resolve(distDir, '_locales', locale, 'messages.json');
    assert(existsSync(msgPath), `Missing locale file: dist/_locales/${locale}/messages.json`);
    const messages = JSON.parse(readFileSync(msgPath, 'utf8'));
    const extName = messages.extName?.message ?? '';
    const extDesc = messages.extDescription?.message ?? '';
    assert(
      typeof extName === 'string' && extName.length > 0 && extName.length <= 45,
      `${locale}.extName length (${extName.length}) must be 1..45`,
    );
    assert(
      typeof extDesc === 'string' && extDesc.length > 0 && extDesc.length <= 132,
      `${locale}.extDescription length (${extDesc.length}) must be 1..132`,
    );
  }
}

async function main() {
  const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));
  const version = pkg.version;
  assert(typeof version === 'string' && version.length > 0, 'Invalid package.json version');

  execFileSync(process.execPath, [resolve(__dirname, 'build.mjs')], {
    cwd: rootDir,
    stdio: 'inherit',
  });

  validateDist(version);

  const zip = new JSZip();
  const files = collectFiles(distDir);
  for (const filePath of files) {
    const relPath = relative(distDir, filePath).split('\\').join('/');
    zip.file(relPath, readFileSync(filePath));
  }

  mkdirSync(releaseDir, { recursive: true });
  const zipFilename = `markdown-exporter-for-gemini-notebook-v${version}.zip`;
  const zipPath = resolve(releaseDir, zipFilename);

  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });
  writeFileSync(zipPath, buffer);

  // 回读校验 ZIP 内容与根目录结构
  const verifyZip = await JSZip.loadAsync(readFileSync(zipPath));
  const entries = Object.keys(verifyZip.files);
  const requiredEntries = [
    'manifest.json',
    'content.js',
    'main-bridge.js',
    'popup.html',
    'popup.js',
    'popup.css',
    'icons/icon-16.png',
    'icons/icon-32.png',
    'icons/icon-48.png',
    'icons/icon-128.png',
  ];
  for (const req of requiredEntries) {
    assert(entries.includes(req), `ZIP missing required root entry: ${req}`);
  }
  assert(!entries.some((name) => name.includes('\\')), 'ZIP contains non-POSIX backslash path');

  const sizeKb = (statSync(zipPath).size / 1024).toFixed(1);
  console.log(`[pack] created ${zipPath} (${sizeKb} KB, ${files.length} files)`);
}

await main();
