import { build } from 'vite';
import { cpSync, existsSync, mkdirSync, rmSync, watch as fsWatch } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const distDir = resolve(rootDir, 'dist');
const publicDir = resolve(rootDir, 'public');
const srcDir = resolve(rootDir, 'src');

const isWatch = process.argv.includes('--watch');

function copyPublicAssets() {
  if (!existsSync(distDir)) {
    mkdirSync(distDir, { recursive: true });
  }
  cpSync(resolve(publicDir, 'manifest.json'), resolve(distDir, 'manifest.json'));
  const iconsSrc = resolve(publicDir, 'icons');
  const iconsDest = resolve(distDir, 'icons');
  if (existsSync(iconsSrc)) {
    cpSync(iconsSrc, iconsDest, { recursive: true });
  }
  const localesSrc = resolve(publicDir, '_locales');
  const localesDest = resolve(distDir, '_locales');
  if (existsSync(localesSrc)) {
    cpSync(localesSrc, localesDest, { recursive: true });
  }
}

async function buildIifeTarget(entryRelativePath, outputFilename, name) {
  await build({
    configFile: false,
    root: rootDir,
    logLevel: 'warn',
    build: {
      outDir: distDir,
      emptyOutDir: false,
      sourcemap: false,
      minify: 'esbuild',
      lib: {
        entry: resolve(rootDir, entryRelativePath),
        name,
        formats: ['iife'],
        fileName: () => outputFilename,
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });
}

async function buildPopupTarget() {
  const popupSrcDir = resolve(srcDir, 'popup');
  await build({
    configFile: false,
    root: popupSrcDir,
    base: './',
    logLevel: 'warn',
    build: {
      outDir: distDir,
      emptyOutDir: false,
      sourcemap: false,
      minify: 'esbuild',
      rollupOptions: {
        input: resolve(popupSrcDir, 'popup.html'),
        output: {
          entryFileNames: 'popup.js',
          chunkFileNames: 'popup-[name].js',
          assetFileNames: (assetInfo) => {
            if (assetInfo.name && assetInfo.name.endsWith('.css')) {
              return 'popup.css';
            }
            return '[name][extname]';
          },
        },
      },
    },
  });
}

async function runBuild() {
  const startedAt = Date.now();
  rmSync(distDir, { recursive: true, force: true });
  mkdirSync(distDir, { recursive: true });

  await buildIifeTarget('src/content/main-bridge.ts', 'main-bridge.js', 'GneMainBridge');
  await buildIifeTarget('src/content/index.ts', 'content.js', 'GneContentScript');
  await buildPopupTarget();
  copyPublicAssets();

  console.log(`[build] dist/ built in ${Date.now() - startedAt}ms`);
}

await runBuild();

if (isWatch) {
  let timer = null;
  let running = false;
  let pending = false;

  const trigger = async () => {
    if (running) {
      pending = true;
      return;
    }
    running = true;
    try {
      await runBuild();
    } catch (err) {
      console.error('[build] failed:', err);
    } finally {
      running = false;
      if (pending) {
        pending = false;
        void trigger();
      }
    }
  };

  for (const dir of [srcDir, publicDir]) {
    fsWatch(dir, { recursive: true }, () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void trigger();
      }, 200);
    });
  }
  console.log('[build] watching src/ and public/...');
}
