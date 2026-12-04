import React, { useRef } from 'react';
import type { LoadedPdfDocument, PendingTabPdf } from '../../domain/types';
import { formatFileSize } from '../../infrastructure/pdf/pdfValidation';
import { CheckCircle2, FileText, RefreshCw, Upload } from './Icons';

interface PdfContextStripProps {
  loadedPdf: LoadedPdfDocument | null;
  pendingTabPdf: PendingTabPdf | null;
  pdfLoadError: string | null;
  isDetectingPdf: boolean;
  isSending: boolean;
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
  isSending,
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
    <div className="px-3 py-2">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={handleFileInputChange}
      />

      {pendingTabPdf && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-sky-100">
              Read {pendingTabPdf.fileName}?
            </p>
            <p className="truncate text-[11px] text-sky-300/80">
              Grants one-time read access to {pendingTabPdf.displayOrigin}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {loadedPdf && (
              <button
                type="button"
                onClick={onDismissPendingTabPdf}
                disabled={isDetectingPdf}
                className="rounded-md border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
              >
                Ignore
              </button>
            )}
            <button
              type="button"
              onClick={() => onAcceptPendingTabPdf(pendingTabPdf.url)}
              disabled={isDetectingPdf || isBusy}
              className="rounded-md bg-sky-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-sky-500 disabled:opacity-50"
            >
              {isDetectingPdf ? 'Reading...' : 'Allow & Read'}
            </button>
          </div>
        </div>
      )}

      {loadedPdf ? (
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <FileText className="h-4 w-4 shrink-0 text-sky-400" />
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-100">
                {loadedPdf.fileName}
              </p>
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span>{formatFileSize(loadedPdf.sizeBytes)}</span>
                {isPdfSynced ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" />
                    Synced with {activeProviderLabel}
                  </span>
                ) : (
                  <span className="text-slate-400">Uploads on first message</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onCheckActiveTab}
              disabled={isDetectingPdf || isSending}
              title="Read PDF from active tab (asks permission)"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isDetectingPdf ? 'animate-spin' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSending}
              title="Pick a local PDF"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              <Upload className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : !pendingTabPdf ? (
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-slate-400">
            {isDetectingPdf
              ? 'Reading PDF from active tab...'
              : (pdfLoadError ?? 'No PDF detected on this tab.')}
          </p>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onCheckActiveTab}
              disabled={isDetectingPdf}
              className="rounded-md border border-slate-700 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
            >
              Check Tab
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-md bg-sky-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-sky-500"
            >
              Pick PDF
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
