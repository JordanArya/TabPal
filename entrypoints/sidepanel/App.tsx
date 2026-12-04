import React, { useCallback, useEffect, useState } from 'react';
import { PROVIDERS } from '../../src/domain/providers';
import type { LoadedPdfDocument } from '../../src/domain/types';
import { Header } from '../../src/sidepanel/components/Header';
import { MessageThread } from '../../src/sidepanel/components/MessageThread';
import { PdfContextStrip } from '../../src/sidepanel/components/PdfContextStrip';
import { PromptComposer } from '../../src/sidepanel/components/PromptComposer';
import { useActivePdf } from '../../src/sidepanel/hooks/useActivePdf';
import { useConversation } from '../../src/sidepanel/hooks/useConversation';

export function App() {
  const [promptInput, setPromptInput] = useState<string>('');

  const {
    selectedProvider,
    conversation,
    isSending,
    isSyncing,
    statusText,
    streamingReply,
    requestError,
    initializeProvider,
    loadSavedConversation,
    selectProvider,
    sendPrompt,
    syncConversation,
    resetConversation,
    openConversationTab,
  } = useConversation();

  const isBusy = isSending || isSyncing;

  const handlePdfLoaded = useCallback(
    async (pdf: LoadedPdfDocument) => {
      await loadSavedConversation(pdf.hash);
    },
    [loadSavedConversation],
  );

  const {
    loadedPdf,
    pendingTabPdf,
    pdfLoadError,
    isDetectingPdf,
    inspectActiveTab,
    readTabPdfWithPermission,
    checkActiveTab,
    loadLocalFile,
    dismissPendingTabPdf,
  } = useActivePdf({
    isBusy,
    onPdfLoaded: handlePdfLoaded,
  });

  useEffect(() => {
    void (async () => {
      await initializeProvider();
      await inspectActiveTab();
    })();
  }, [initializeProvider, inspectActiveTab]);

  const handleSendPrompt = useCallback(
    (overridePrompt?: string) => {
      if (!loadedPdf) return;
      const targetPrompt = overridePrompt ?? promptInput;
      if (!targetPrompt.trim()) return;
      setPromptInput('');
      void sendPrompt(targetPrompt, loadedPdf);
    },
    [loadedPdf, promptInput, sendPrompt],
  );

  const handleDropPdf = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const droppedFile = event.dataTransfer.files?.[0];
    if (droppedFile) {
      void loadLocalFile(droppedFile, 'Failed to read dropped file.');
    }
  };

  const activeProviderConfig = PROVIDERS[selectedProvider];
  const isPdfSynced = Boolean(
    conversation?.isPdfUploaded && conversation.conversationUrl,
  );
  const messages = conversation?.messages ?? [];

  return (
    <div
      className="flex h-full flex-col bg-slate-950 text-slate-100"
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDropPdf}
    >
      <Header
        selectedProvider={selectedProvider}
        hasConversationUrl={Boolean(conversation?.conversationUrl)}
        canResetConversation={Boolean(loadedPdf && messages.length > 0)}
        isBusy={isBusy}
        isSyncing={isSyncing}
        onSelectProvider={(provider) => void selectProvider(provider, loadedPdf)}
        onSyncConversation={() => {
          if (loadedPdf) {
            void syncConversation(loadedPdf);
          }
        }}
        onOpenConversationTab={() => void openConversationTab()}
        onResetConversation={() => {
          if (loadedPdf) {
            void resetConversation(loadedPdf);
          }
        }}
      />

      <PdfContextStrip
        loadedPdf={loadedPdf}
        pendingTabPdf={pendingTabPdf}
        pdfLoadError={pdfLoadError}
        isDetectingPdf={isDetectingPdf}
        isSending={isSending}
        isBusy={isBusy}
        isPdfSynced={isPdfSynced}
        activeProviderLabel={activeProviderConfig.label}
        onDismissPendingTabPdf={dismissPendingTabPdf}
        onAcceptPendingTabPdf={(url) => void readTabPdfWithPermission(url, false)}
        onCheckActiveTab={() => void checkActiveTab()}
        onSelectLocalFile={(file) => void loadLocalFile(file)}
      />

      <MessageThread
        messages={messages}
        streamingReply={streamingReply}
        statusText={statusText}
        requestError={requestError}
        hasLoadedPdf={Boolean(loadedPdf)}
        isSending={isSending}
        activeProviderLabel={activeProviderConfig.label}
        onSelectQuickPrompt={(suggestion) => handleSendPrompt(suggestion)}
      />

      <PromptComposer
        promptInput={promptInput}
        placeholder={
          loadedPdf
            ? `Ask ${activeProviderConfig.label} about ${loadedPdf.fileName}...`
            : 'Open or drop a PDF to start chatting...'
        }
        isDisabled={!loadedPdf || isBusy}
        isSending={isSending}
        onChangePrompt={setPromptInput}
        onSubmit={() => handleSendPrompt()}
      />
    </div>
  );
}
