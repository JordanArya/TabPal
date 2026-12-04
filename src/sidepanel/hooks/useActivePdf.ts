import { useCallback, useEffect, useRef, useState } from 'react';
import { isProviderWebUrl } from '../../domain/providers';
import type { LoadedPdfDocument, PendingTabPdf } from '../../domain/types';
import {
  requestTemporaryOriginPermission,
  revokeTemporaryOriginPermission,
} from '../../infrastructure/pdf/originPermissions';
import {
  fetchPdfFromTabUrl,
  loadPdfFromLocalFile,
} from '../../infrastructure/pdf/pdfLoader';
import {
  extractDisplayOrigin,
  extractFileNameFromUrl,
  isInternalBrowserUrl,
  isLikelyPdfUrl,
  normalizePdfTabUrl,
} from '../../infrastructure/pdf/pdfValidation';
import {
  getActiveTabUrl,
  subscribeToActiveTabChanges,
} from '../../infrastructure/tabs/activeTabService';

const MAX_CACHED_ACCEPTED_PDFS = 10;

interface UseActivePdfOptions {
  isBusy: boolean;
  onPdfLoaded: (pdf: LoadedPdfDocument) => Promise<void>;
}

export interface ActivePdfState {
  loadedPdf: LoadedPdfDocument | null;
  pendingTabPdf: PendingTabPdf | null;
  pdfLoadError: string | null;
  isDetectingPdf: boolean;
  inspectActiveTab: () => Promise<void>;
  readTabPdfWithPermission: (
    targetUrl: string,
    allowAnyUrl: boolean,
  ) => Promise<void>;
  checkActiveTab: () => Promise<void>;
  loadLocalFile: (file: File, fallbackErrorMessage?: string) => Promise<void>;
  dismissPendingTabPdf: () => void;
}

export function useActivePdf({
  isBusy,
  onPdfLoaded,
}: UseActivePdfOptions): ActivePdfState {
  const [loadedPdf, setLoadedPdf] = useState<LoadedPdfDocument | null>(null);
  const [pendingTabPdf, setPendingTabPdf] = useState<PendingTabPdf | null>(null);
  const [pdfLoadError, setPdfLoadError] = useState<string | null>(null);
  const [isDetectingPdf, setIsDetectingPdf] = useState<boolean>(false);

  const loadedPdfRef = useRef<LoadedPdfDocument | null>(loadedPdf);
  const onPdfLoadedRef = useRef(onPdfLoaded);
  const acceptedPdfCacheRef = useRef<Map<string, LoadedPdfDocument>>(new Map());
  const detectionSequenceRef = useRef<number>(0);

  loadedPdfRef.current = loadedPdf;
  onPdfLoadedRef.current = onPdfLoaded;

  const inspectActiveTab = useCallback(async () => {
    const sequenceId = detectionSequenceRef.current + 1;
    detectionSequenceRef.current = sequenceId;

    try {
      const tabUrl = await getActiveTabUrl();
      if (detectionSequenceRef.current !== sequenceId) return;

      const currentPdf = loadedPdfRef.current;

      // Switching to an AI provider tab should not wipe out the currently loaded PDF context.
      if (tabUrl && isProviderWebUrl(tabUrl) && currentPdf) {
        setPendingTabPdf(null);
        return;
      }

      if (!tabUrl || isInternalBrowserUrl(tabUrl)) {
        setPendingTabPdf(null);
        if (!currentPdf) {
          setPdfLoadError('Open a PDF tab or drop a PDF file below.');
        }
        return;
      }

      const normalizedTabUrl = normalizePdfTabUrl(tabUrl);

      if (
        currentPdf &&
        normalizePdfTabUrl(currentPdf.sourceUrl) === normalizedTabUrl
      ) {
        setPendingTabPdf(null);
        setPdfLoadError(null);
        return;
      }

      const cachedPdf = acceptedPdfCacheRef.current.get(normalizedTabUrl);
      if (cachedPdf) {
        acceptedPdfCacheRef.current.delete(normalizedTabUrl);
        acceptedPdfCacheRef.current.set(normalizedTabUrl, cachedPdf);
        setPendingTabPdf(null);
        setPdfLoadError(null);
        setLoadedPdf(cachedPdf);
        await onPdfLoadedRef.current(cachedPdf);
        return;
      }

      if (isLikelyPdfUrl(tabUrl)) {
        setPdfLoadError(null);
        setPendingTabPdf({
          url: tabUrl,
          fileName: extractFileNameFromUrl(tabUrl),
          displayOrigin: extractDisplayOrigin(tabUrl),
        });
        return;
      }

      setPendingTabPdf(null);
      if (!currentPdf) {
        setPdfLoadError(
          'Current tab is not a PDF. Open a PDF, click Check Tab, or pick one below.',
        );
      }
    } catch {
      if (detectionSequenceRef.current !== sequenceId) return;
      setPendingTabPdf(null);
    }
  }, []);

  const readTabPdfWithPermission = useCallback(
    async (targetUrl: string, allowAnyUrl: boolean) => {
      const sequenceId = detectionSequenceRef.current + 1;
      detectionSequenceRef.current = sequenceId;

      setIsDetectingPdf(true);
      setPdfLoadError(null);

      let grantedOriginPattern: string | null = null;
      try {
        const permissionResult =
          await requestTemporaryOriginPermission(targetUrl);
        grantedOriginPattern = permissionResult.originPattern;

        if (!permissionResult.granted) {
          if (detectionSequenceRef.current === sequenceId) {
            setPdfLoadError(
              `Permission denied to read PDF from ${extractDisplayOrigin(targetUrl)}.`,
            );
          }
          return;
        }

        const pdfDocument = await fetchPdfFromTabUrl(targetUrl, {
          allowAnyUrl,
        });
        if (detectionSequenceRef.current !== sequenceId) return;

        if (!pdfDocument) {
          setPendingTabPdf(null);
          setPdfLoadError(
            'Current tab did not return a PDF. Open a PDF or pick a local file.',
          );
          return;
        }

        const normalizedTargetUrl = normalizePdfTabUrl(targetUrl);
        acceptedPdfCacheRef.current.delete(normalizedTargetUrl);
        acceptedPdfCacheRef.current.set(normalizedTargetUrl, pdfDocument);
        if (acceptedPdfCacheRef.current.size > MAX_CACHED_ACCEPTED_PDFS) {
          const oldestKey = acceptedPdfCacheRef.current.keys().next().value;
          if (oldestKey !== undefined) {
            acceptedPdfCacheRef.current.delete(oldestKey);
          }
        }

        setPendingTabPdf(null);
        setLoadedPdf(pdfDocument);
        await onPdfLoadedRef.current(pdfDocument);
      } catch (error) {
        if (detectionSequenceRef.current !== sequenceId) return;
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to read a PDF from the active tab.';
        setPdfLoadError(message);
      } finally {
        await revokeTemporaryOriginPermission(grantedOriginPattern);
        if (detectionSequenceRef.current === sequenceId) {
          setIsDetectingPdf(false);
        }
      }
    },
    [],
  );

  const checkActiveTab = useCallback(async () => {
    const tabUrl = await getActiveTabUrl();
    if (!tabUrl || isInternalBrowserUrl(tabUrl)) {
      setPendingTabPdf(null);
      setPdfLoadError('Open a PDF tab or pick a local PDF file.');
      return;
    }
    await readTabPdfWithPermission(tabUrl, true);
  }, [readTabPdfWithPermission]);

  const loadLocalFile = useCallback(
    async (file: File, fallbackErrorMessage = 'Failed to load PDF file.') => {
      setIsDetectingPdf(true);
      setPdfLoadError(null);
      try {
        const pdfDocument = await loadPdfFromLocalFile(file);
        setPendingTabPdf(null);
        setLoadedPdf(pdfDocument);
        await onPdfLoadedRef.current(pdfDocument);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : fallbackErrorMessage;
        setPdfLoadError(message);
      } finally {
        setIsDetectingPdf(false);
      }
    },
    [],
  );

  const dismissPendingTabPdf = useCallback(() => {
    setPendingTabPdf(null);
  }, []);

  useEffect(() => {
    return subscribeToActiveTabChanges(() => {
      if (!isBusy) {
        void inspectActiveTab();
      }
    });
  }, [inspectActiveTab, isBusy]);

  return {
    loadedPdf,
    pendingTabPdf,
    pdfLoadError,
    isDetectingPdf,
    inspectActiveTab,
    readTabPdfWithPermission,
    checkActiveTab,
    loadLocalFile,
    dismissPendingTabPdf,
  };
}
