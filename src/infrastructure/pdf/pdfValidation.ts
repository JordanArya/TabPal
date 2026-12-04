const INTERNAL_URL_PREFIXES = [
  'edge://',
  'chrome://',
  'chrome-extension://',
  'extension://',
  'about:',
  'devtools://',
  'view-source:',
] as const;

const PDF_MAGIC_HEADER = '%PDF-';
const PDF_HEADER_SCAN_LIMIT_BYTES = 1024;
export const MAX_PDF_SIZE_BYTES = 50 * 1024 * 1024;

export function normalizePdfTabUrl(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return url;
  }
}

export function extractOriginPermissionPattern(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return `${parsed.origin}/*`;
  } catch {
    return null;
  }
}

export function extractDisplayOrigin(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'file:') {
      return 'local file';
    }
    return parsed.hostname;
  } catch {
    return 'this page';
  }
}

export function isInternalBrowserUrl(url: string): boolean {
  return INTERNAL_URL_PREFIXES.some((prefix) => url.startsWith(prefix));
}

export function isLikelyPdfUrl(url: string): boolean {
  if (!url || isInternalBrowserUrl(url)) {
    return false;
  }

  try {
    const parsedUrl = new URL(url);
    const lowerPath = parsedUrl.pathname.toLowerCase();
    return (
      lowerPath.endsWith('.pdf') ||
      lowerPath.includes('/pdf/') ||
      parsedUrl.search.toLowerCase().includes('.pdf')
    );
  } catch {
    return false;
  }
}

export function extractFileNameFromUrl(url: string): string {
  try {
    const parsedUrl = new URL(url);
    const segments = parsedUrl.pathname.split('/').filter(Boolean);
    const lastSegment = segments[segments.length - 1];
    if (!lastSegment) {
      return 'document.pdf';
    }
    const decoded = decodeURIComponent(lastSegment);
    return decoded.toLowerCase().endsWith('.pdf') ? decoded : `${decoded}.pdf`;
  } catch {
    return 'document.pdf';
  }
}

export function hasPdfMagicHeader(bytes: ArrayBuffer): boolean {
  if (bytes.byteLength < PDF_MAGIC_HEADER.length) {
    return false;
  }
  const scanLength = Math.min(bytes.byteLength, PDF_HEADER_SCAN_LIMIT_BYTES);
  const headerSlice = new Uint8Array(bytes, 0, scanLength);
  const decodedHeader = new TextDecoder('ascii').decode(headerSlice);
  return decodedHeader.includes(PDF_MAGIC_HEADER);
}

export async function computePdfSha256(bytes: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  const hashBytes = new Uint8Array(hashBuffer);
  return Array.from(hashBytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function formatFileSize(sizeBytes: number): string {
  if (sizeBytes < 1024) {
    return `${sizeBytes} B`;
  }
  const kilobytes = sizeBytes / 1024;
  if (kilobytes < 1024) {
    return `${kilobytes.toFixed(1)} KB`;
  }
  const megabytes = kilobytes / 1024;
  return `${megabytes.toFixed(2)} MB`;
}
