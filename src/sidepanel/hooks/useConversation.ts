import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_PROVIDER_ID, PROVIDERS } from '../../domain/providers';
import { reconcileConversationMessages } from '../../domain/reconcileConversation';
import type {
  ChatMessage,
  LoadedPdfDocument,
  PdfConversation,
  PromptStatusPhase,
  ProviderId,
} from '../../domain/types';
import {
  openConversationSyncSession,
  openPromptStreamSession,
  type BridgeConnectionHandle,
} from '../../infrastructure/bridge/panelBridgeClient';
import {
  sanitizeChatMessages,
  sanitizeMessageHtml,
} from '../../infrastructure/html/htmlSanitizer';
import {
  deleteConversation,
  getConversation,
  getSelectedProvider,
  setSelectedProvider as persistSelectedProvider,
  upsertConversationMessages,
} from '../../infrastructure/storage/conversationStore';
import { openOrFocusProviderConversationTab } from '../../infrastructure/tabs/activeTabService';

const PHASE_LABELS: Record<PromptStatusPhase, string> = {
  'opening-tab': 'Opening AI web tab...',
  'uploading-pdf': 'Uploading PDF (first time only)...',
  'sending-prompt': 'Sending prompt...',
  streaming: 'Receiving response...',
  completed: '',
  error: '',
};

export interface ConversationState {
  selectedProvider: ProviderId;
  conversation: PdfConversation | null;
  isSending: boolean;
  isSyncing: boolean;
  statusText: string | null;
  streamingReply: string;
  requestError: string | null;
  initializeProvider: () => Promise<ProviderId>;
  loadSavedConversation: (
    pdfHash: string,
    provider?: ProviderId,
  ) => Promise<void>;
  selectProvider: (
    provider: ProviderId,
    loadedPdf: LoadedPdfDocument | null,
  ) => Promise<void>;
  sendPrompt: (prompt: string, loadedPdf: LoadedPdfDocument) => Promise<void>;
  syncConversation: (loadedPdf: LoadedPdfDocument) => Promise<void>;
  resetConversation: (loadedPdf: LoadedPdfDocument) => Promise<void>;
  openConversationTab: () => Promise<void>;
}

export function useConversation(): ConversationState {
  const [selectedProvider, setSelectedProvider] =
    useState<ProviderId>(DEFAULT_PROVIDER_ID);
  const [conversation, setConversation] = useState<PdfConversation | null>(null);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [streamingReply, setStreamingReply] = useState<string>('');
  const [requestError, setRequestError] = useState<string | null>(null);

  const activeConnectionRef = useRef<BridgeConnectionHandle | null>(null);
  const selectedProviderRef = useRef<ProviderId>(selectedProvider);
  selectedProviderRef.current = selectedProvider;

  useEffect(() => {
    return () => {
      activeConnectionRef.current?.disconnect();
      activeConnectionRef.current = null;
    };
  }, []);

  const initializeProvider = useCallback(async (): Promise<ProviderId> => {
    const savedProvider = await getSelectedProvider();
    selectedProviderRef.current = savedProvider;
    setSelectedProvider(savedProvider);
    return savedProvider;
  }, []);

  const loadSavedConversation = useCallback(
    async (pdfHash: string, provider?: ProviderId) => {
      const targetProvider = provider ?? selectedProviderRef.current;
      const existing = await getConversation(pdfHash, targetProvider);
      setConversation(existing);
      setStreamingReply('');
      setRequestError(null);
    },
    [],
  );

  const selectProvider = useCallback(
    async (provider: ProviderId, loadedPdf: LoadedPdfDocument | null) => {
      if (isSending || isSyncing || provider === selectedProviderRef.current) {
        return;
      }
      selectedProviderRef.current = provider;
      setSelectedProvider(provider);
      await persistSelectedProvider(provider);
      if (loadedPdf) {
        await loadSavedConversation(loadedPdf.hash, provider);
      }
    },
    [isSending, isSyncing, loadSavedConversation],
  );

  const resetConversation = useCallback(
    async (loadedPdf: LoadedPdfDocument) => {
      if (isSending || isSyncing) return;
      await deleteConversation(loadedPdf.hash, selectedProviderRef.current);
      setConversation(null);
      setStreamingReply('');
      setRequestError(null);
    },
    [isSending, isSyncing],
  );

  const openConversationTab = useCallback(async () => {
    await openOrFocusProviderConversationTab(
      selectedProviderRef.current,
      conversation?.conversationUrl,
    );
  }, [conversation?.conversationUrl]);

  const syncConversation = useCallback(
    async (loadedPdf: LoadedPdfDocument) => {
      const existingConversationUrl = conversation?.conversationUrl ?? null;
      if (!existingConversationUrl || isSending || isSyncing) {
        return;
      }

      const targetProvider = selectedProviderRef.current;
      setRequestError(null);
      setIsSyncing(true);
      setStatusText(`Syncing conversation with ${PROVIDERS[targetProvider].label}...`);

      activeConnectionRef.current?.disconnect();
      const requestId = crypto.randomUUID();

      activeConnectionRef.current = openConversationSyncSession({
        payload: {
          requestId,
          provider: targetProvider,
          existingConversationUrl,
        },
        onResult: (message) => {
          void (async () => {
            try {
              if (message.errorMessage) {
                setRequestError(message.errorMessage);
                return;
              }

              const latestStored = await getConversation(
                loadedPdf.hash,
                targetProvider,
              );
              const storedMessages = latestStored?.messages ?? [];
              const reconciliation = reconcileConversationMessages(
                storedMessages,
                message.messages,
              );
              const resolvedConversationUrl =
                message.conversationUrl ?? existingConversationUrl;

              if (reconciliation.didChange) {
                const synced = await upsertConversationMessages({
                  pdfHash: loadedPdf.hash,
                  pdfName: loadedPdf.fileName,
                  pdfUrl: loadedPdf.sourceUrl,
                  provider: targetProvider,
                  messages: sanitizeChatMessages(reconciliation.messages),
                  conversationUrl: resolvedConversationUrl,
                  isPdfUploaded: true,
                });
                setConversation(synced);
              }
            } finally {
              activeConnectionRef.current = null;
              setStatusText(null);
              setIsSyncing(false);
            }
          })();
        },
        onDisconnectError: (errorMessage) => {
          activeConnectionRef.current = null;
          setRequestError(errorMessage);
          setStatusText(null);
          setIsSyncing(false);
        },
      });
    },
    [conversation?.conversationUrl, isSending, isSyncing],
  );

  const sendPrompt = useCallback(
    async (prompt: string, loadedPdf: LoadedPdfDocument) => {
      const trimmedPrompt = prompt.trim();
      if (!trimmedPrompt || isSending || isSyncing) return;

      const targetProvider = selectedProviderRef.current;
      setRequestError(null);
      setIsSending(true);
      setStreamingReply('');

      const existingRecord = await getConversation(
        loadedPdf.hash,
        targetProvider,
      );
      const shouldUploadPdf = !(
        existingRecord?.isPdfUploaded && existingRecord.conversationUrl
      );
      const existingConversationUrl =
        existingRecord?.isPdfUploaded && existingRecord.conversationUrl
          ? existingRecord.conversationUrl
          : null;

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: trimmedPrompt,
        contentFormat: 'plain',
        timestamp: Date.now(),
      };

      const messagesWithUser = [...(existingRecord?.messages ?? []), userMessage];
      const updatedAfterUser = await upsertConversationMessages({
        pdfHash: loadedPdf.hash,
        pdfName: loadedPdf.fileName,
        pdfUrl: loadedPdf.sourceUrl,
        provider: targetProvider,
        messages: messagesWithUser,
      });
      setConversation(updatedAfterUser);

      activeConnectionRef.current?.disconnect();

      const requestId = crypto.randomUUID();
      let isRequestSettled = false;
      let savedConversationUrl = existingConversationUrl;
      let pendingStorageWrite: Promise<void> = Promise.resolve();

      activeConnectionRef.current = openPromptStreamSession({
        payload: {
          requestId,
          provider: targetProvider,
          prompt: trimmedPrompt,
          pdfHash: loadedPdf.hash,
          pdfName: loadedPdf.fileName,
          pdfUrl: loadedPdf.sourceUrl,
          shouldUploadPdf,
          existingConversationUrl,
        },
        pdfBytes: shouldUploadPdf ? loadedPdf.bytes : undefined,
        onEvent: (event) => {
          if (
            event.phase === 'opening-tab' ||
            event.phase === 'uploading-pdf' ||
            event.phase === 'sending-prompt'
          ) {
            setStatusText(PHASE_LABELS[event.phase]);
            return;
          }

          if (event.phase === 'streaming') {
            setStatusText(PHASE_LABELS.streaming);
            if (event.partialContent) {
              setStreamingReply(sanitizeMessageHtml(event.partialContent));
            }
            if (
              event.conversationUrl &&
              event.conversationUrl !== savedConversationUrl
            ) {
              const capturedConversationUrl = event.conversationUrl;
              savedConversationUrl = capturedConversationUrl;
              pendingStorageWrite = pendingStorageWrite.then(async () => {
                if (isRequestSettled) return;
                const updated = await upsertConversationMessages({
                  pdfHash: loadedPdf.hash,
                  pdfName: loadedPdf.fileName,
                  pdfUrl: loadedPdf.sourceUrl,
                  provider: targetProvider,
                  messages: messagesWithUser,
                  conversationUrl: capturedConversationUrl,
                  isPdfUploaded: true,
                });
                if (!isRequestSettled) {
                  setConversation(updated);
                }
              });
            }
            return;
          }

          if (event.phase === 'completed') {
            isRequestSettled = true;
            pendingStorageWrite = pendingStorageWrite.then(async () => {
              const assistantMessage: ChatMessage = {
                id: crypto.randomUUID(),
                role: 'assistant',
                content: sanitizeMessageHtml(event.finalContent ?? ''),
                contentFormat: 'html',
                timestamp: Date.now(),
              };
              const resolvedConversationUrl =
                event.conversationUrl ?? savedConversationUrl ?? null;
              const localMessagesWithReply = [
                ...messagesWithUser,
                assistantMessage,
              ];
              const reconciledMessages =
                event.scrapedMessages && event.scrapedMessages.length > 0
                  ? reconcileConversationMessages(
                      localMessagesWithReply,
                      event.scrapedMessages,
                    ).messages
                  : localMessagesWithReply;
              const finalized = await upsertConversationMessages({
                pdfHash: loadedPdf.hash,
                pdfName: loadedPdf.fileName,
                pdfUrl: loadedPdf.sourceUrl,
                provider: targetProvider,
                messages: sanitizeChatMessages(reconciledMessages),
                conversationUrl: resolvedConversationUrl,
                isPdfUploaded: Boolean(resolvedConversationUrl),
              });
              setConversation(finalized);
              setStreamingReply('');
              setStatusText(null);
              setIsSending(false);
              activeConnectionRef.current = null;
            });
            return;
          }

          if (event.phase === 'error') {
            isRequestSettled = true;
            activeConnectionRef.current = null;
            setRequestError(
              event.errorMessage ??
                'Unexpected error communicating with AI tab.',
            );
            setStatusText(null);
            setIsSending(false);
          }
        },
        onDisconnectError: (errorMessage) => {
          isRequestSettled = true;
          activeConnectionRef.current = null;
          setRequestError(errorMessage);
          setStatusText(null);
          setIsSending(false);
        },
      });
    },
    [isSending, isSyncing],
  );

  return {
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
  };
}
