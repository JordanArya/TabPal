import { PROVIDER_ORIGIN_PATTERNS } from '../../domain/providers';
import { extractOriginPermissionPattern } from './pdfValidation';

export interface TemporaryOriginPermissionResult {
  granted: boolean;
  originPattern: string | null;
}

export async function requestTemporaryOriginPermission(
  url: string,
): Promise<TemporaryOriginPermissionResult> {
  const originPattern = extractOriginPermissionPattern(url);
  if (!originPattern || PROVIDER_ORIGIN_PATTERNS.has(originPattern)) {
    return { granted: true, originPattern: null };
  }
  const granted = await chrome.permissions.request({
    origins: [originPattern],
  });
  return { granted, originPattern: granted ? originPattern : null };
}

export async function revokeTemporaryOriginPermission(
  originPattern: string | null,
): Promise<void> {
  if (!originPattern || PROVIDER_ORIGIN_PATTERNS.has(originPattern)) {
    return;
  }
  try {
    await chrome.permissions.remove({ origins: [originPattern] });
  } catch {
    // Ignore if already revoked or unavailable.
  }
}
