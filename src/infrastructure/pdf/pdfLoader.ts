import type { LoadedPdfDocument } from '../../domain/types';
import {
  computePdfSha256,
  extractFileNameFromUrl,
  formatFileSize,
  hasPdfMagicHeader,
  isInternalBrowserUrl,
  isLikelyPdfUrl,
  MAX_PDF_SIZE_BYTES,
} from './pdfValidation';

export interface FetchTabPdfOptions {
  allowAnyUrl?: boolean;
}

export async function fetchPdfFromTabUrl(
  tabUrl: string,
  options: FetchTabPdfOptions = {},
): Promise<LoadedPdfDocument | null> {
  if (!tabUrl || isInternalBrowserUrl(tabUrl)) {
    return null;
  }

  let parsedProtocol: string;
  try {
    parsedProtocol = new URL(tabUrl).protocol;
  } catch {
    return null;
  }
  if (
    parsedProtocol !== 'https:' &&
    parsedProtocol !== 'http:' &&
    parsedProtocol !== 'file:'
  ) {
    return null;
  }

  if (!options.allowAnyUrl && !isLikelyPdfUrl(tabUrl)) {
    return null;
  }

  let response: Response;
  try {
    response = await fetch(tabUrl, { credentials: 'include' });
  } catch (error) {
    if (parsedProtocol === 'file:') {
      throw new Error(
        'Cannot read local PDF. Enable "Allow access to file URLs" for TabPal in edge://extensions, or drag & drop the PDF here.',
      );
    }
    throw error;
  }

  if (!response.ok) {
    return null;
  }

  const contentLengthHeader = response.headers.get('content-length');
  if (contentLengthHeader) {
    const declaredSize = Number(contentLengthHeader);
    if (Number.isFinite(declaredSize) && declaredSize > MAX_PDF_SIZE_BYTES) {
      throw new Error(
        `PDF exceeds the ${formatFileSize(MAX_PDF_SIZE_BYTES)} safety limit.`,
      );
    }
  }

  const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > MAX_PDF_SIZE_BYTES) {
    throw new Error(
      `PDF exceeds the ${formatFileSize(MAX_PDF_SIZE_BYTES)} safety limit.`,
    );
  }

  const isPdfResponse =
    contentType.includes('application/pdf') || hasPdfMagicHeader(bytes);

  if (!isPdfResponse) {
    return null;
  }

  const hash = await computePdfSha256(bytes);
  return {
    hash,
    fileName: extractFileNameFromUrl(tabUrl),
    sourceUrl: tabUrl,
    sourceKind: 'active-tab',
    sizeBytes: bytes.byteLength,
    bytes,
  };
}

export async function loadPdfFromLocalFile(
  file: File,
): Promise<LoadedPdfDocument> {
  if (file.size > MAX_PDF_SIZE_BYTES) {
    throw new Error(
      `"${file.name}" exceeds the ${formatFileSize(MAX_PDF_SIZE_BYTES)} safety limit.`,
    );
  }

  const bytes = await file.arrayBuffer();
  if (!hasPdfMagicHeader(bytes)) {
    throw new Error(`"${file.name}" does not appear to be a valid PDF file.`);
  }

  const hash = await computePdfSha256(bytes);
  return {
    hash,
    fileName: file.name,
    sourceUrl: `local://${file.name}`,
    sourceKind: 'local-upload',
    sizeBytes: bytes.byteLength,
    bytes,
  };
}
