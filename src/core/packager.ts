import JSZip from 'jszip';

export interface PackableFile {
  filenameBase: string;
  content: string;
}

const WINDOWS_RESERVED_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

export function sanitizeFilename(name: string, maxLength = 80): string {
  let cleaned = (name ?? '')
    .replace(/[\\/:*?"<>|]/g, '_')
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x1f\x7f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '');

  if (!cleaned || WINDOWS_RESERVED_NAMES.test(cleaned)) {
    cleaned = cleaned ? `_${cleaned}` : 'untitled';
  }

  if (cleaned.length > maxLength) {
    cleaned = cleaned.slice(0, maxLength).trim().replace(/[. ]+$/g, '');
  }

  return cleaned || 'untitled';
}

export function deduplicateFilename(
  baseName: string,
  extension: string,
  usedNames: Set<string>,
): string {
  const ext = extension.startsWith('.') ? extension : `.${extension}`;
  let cleanedBase = baseName ?? '';
  if (ext.toLowerCase() === '.md') {
    cleanedBase = cleanedBase.replace(/\.(md|markdown)+$/i, '');
  }
  const safeBase = sanitizeFilename(cleanedBase);
  let candidate = `${safeBase}${ext}`;
  let counter = 1;

  while (usedNames.has(candidate.toLowerCase())) {
    candidate = `${safeBase} (${counter})${ext}`;
    counter += 1;
  }

  usedNames.add(candidate.toLowerCase());
  return candidate;
}

export function buildZipFilename(notebookTitle: string, date = new Date()): string {
  const safeTitle = sanitizeFilename(notebookTitle || 'Gemini Notebook', 60);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${safeTitle}_${yyyy}${mm}${dd}.zip`;
}

export async function createZipBlob(files: PackableFile[]): Promise<Blob> {
  const zip = new JSZip();
  const usedNames = new Set<string>();

  for (const file of files) {
    const filename = deduplicateFilename(file.filenameBase, '.md', usedNames);
    zip.file(filename, file.content);
  }

  return zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

export function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 15_000);
}
