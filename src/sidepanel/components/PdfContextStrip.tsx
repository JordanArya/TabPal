import React, { useRef } from 'react';
import type { LoadedPdfDocument, PendingTabPdf } from '../../domain/types';
import { formatFileSize } from '../../infrastructure/pdf/pdfValidation';
import { CheckCircle2, FileText } from './Icons';

interface PdfContextStripProps {
  loadedPdf: LoadedPdfDocument | null;
  pendingTabPdf: PendingTabPdf | null;
  pdfLoadError: string | null;
  isDetectingPdf: boolean;
  isBusy: boolean;
  isPdfSynced: boolean;
  activeProviderLabel: string;
  onDismissPendingTabPdf: () => void;
  onAcceptPendingTabPdf: (url: string) => void;
  onCheckActiveTab: () => void;
  onSelectLocalFile: (file: File) => void;
}

export function PdfContextStrip({
  loadedPdf,
  pendingTabPdf,
  pdfLoadError,
  isDetectingPdf,
  isBusy,
  isPdfSynced,
  activeProviderLabel,
  onDismissPendingTabPdf,
  onAcceptPendingTabPdf,
  onCheckActiveTab,
  onSelectLocalFile,
}: PdfContextStripProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileInputChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      onSelectLocalFile(file);
    }
  };

  return (
    <div className="px-[12px] pt-[12px] pb-[8px]">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={handleFileInputChange}
      />

      {pendingTabPdf && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-[8px] border border-[var(--banner-border)] bg-[var(--banner-bg)] px-2.5 py-2">
          <div className="min-w-0">
            <p
              title={pendingTabPdf.fileName}
              className="truncate text-[12px] font-medium text-[var(--text-primary)]"
            >
              Read {pendingTabPdf.fileName}?
            </p>
            <p className="truncate text-[11px] text-[var(--text-muted)]">
              Grants one-time read access to {pendingTabPdf.displayOrigin}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {loadedPdf && (
              <button
                type="button"
                onClick={onDismissPendingTabPdf}
                disabled={isDetectingPdf}
                className="cursor-pointer rounded-[6px] border border-[var(--border-default)] px-2 py-1 text-[11px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-50"
              >
                Ignore
              </button>
            )}
            <button
              type="button"
              onClick={() => onAcceptPendingTabPdf(pendingTabPdf.url)}
              disabled={isDetectingPdf || isBusy}
              className="cursor-pointer rounded-[6px] bg-[var(--bg-accent)] px-2 py-1 text-[11px] font-medium text-[var(--text-on-accent)] transition-colors hover:bg-[var(--bg-accent-hover)] disabled:opacity-50"
            >
              {isDetectingPdf ? 'Reading...' : 'Allow & Read'}
            </button>
          </div>
        </div>
      )}

      {loadedPdf ? (
        <div className="flex min-w-0 items-center gap-2">
          <FileText className="h-4 w-4 shrink-0 text-[var(--icon-brand)]" />
          <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
            <p
              title={loadedPdf.fileName}
              className="truncate text-[12px] font-medium leading-[16px] text-[var(--text-primary)]"
            >
              {loadedPdf.fileName}
            </p>
            <div className="flex items-center gap-2 text-[11px] leading-[16px] text-[var(--text-muted)]">
              <span className="shrink-0">
                {formatFileSize(loadedPdf.sizeBytes)}
              </span>
              {isPdfSynced ? (
                <span className="inline-flex items-center gap-1 text-[var(--status-emerald)]">
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  Synced with {activeProviderLabel}
                </span>
              ) : (
                <span>Uploads on first message</span>
              )}
            </div>
          </div>
        </div>
      ) : !pendingTabPdf ? (
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 flex-1 text-[11px] leading-[15px] text-[var(--text-muted)]">
            {isDetectingPdf
              ? 'Reading PDF from active tab...'
              : (pdfLoadError ??
                'Current tab is not a PDF. Check tab or pick a file.')}
          </p>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onCheckActiveTab}
              disabled={isDetectingPdf}
              className="cursor-pointer rounded-[6px] border border-[var(--border-default)] px-[8px] py-[4px] text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-50"
            >
              Check Tab
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer rounded-[6px] bg-[var(--bg-accent)] px-[8px] py-[4px] text-[11px] font-medium text-[var(--text-on-accent)] transition-colors hover:bg-[var(--bg-accent-hover)]"
            >
              Pick PDF
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
