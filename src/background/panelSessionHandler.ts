import {
  PANEL_PORT_NAME,
  type PanelInboundMessage,
  type PanelOutboundMessage,
  type PdfChunkEnvelope,
  type StartPromptPayload,
  type SyncConversationPayload,
  type TabBridgeMessage,
} from '../domain/messaging';
import type { ProviderId } from '../domain/types';
import { findOrCreateProviderTab } from './providerTabManager';
import { acquireServiceWorkerKeepAlive } from './serviceWorkerKeepAlive';
import { connectToTabBridge } from './tabBridgeConnector';

interface PanelSessionContext {
  pendingChunksByRequest: Map<string, PdfChunkEnvelope[]>;
  setActiveBridgePort: (port: chrome.runtime.Port | null) => void;
  clearActiveBridgePortIfMatch: (port: chrome.runtime.Port) => void;
  forwardEventToPanel: (event: PanelOutboundMessage) => void;
}

interface ProviderBridgeSessionOptions {
  provider: ProviderId;
  existingConversationUrl: string | null;
  session: PanelSessionContext;
  onBeforeConnect?: () => void;
  onBridgeMessage: (
    message: TabBridgeMessage,
    settleAndDisconnect: () => void,
  ) => void;
  onUnexpectedDisconnect: (runtimeErrorMessage: string | undefined) => void;
  onSetupError: (error: unknown) => void;
  sendInitialMessages: (tabBridgePort: chrome.runtime.Port) => void;
}

function disconnectPortSafely(port: chrome.runtime.Port): void {
  try {
    port.disconnect();
  } catch {
    // Port was already disconnected.
  }
}

function forwardPdfChunksToBridge(
  tabBridgePort: chrome.runtime.Port,
  pendingChunksByRequest: Map<string, PdfChunkEnvelope[]>,
  requestId: string,
  pdfName: string,
): void {
  const chunks = pendingChunksByRequest.get(requestId) ?? [];
  pendingChunksByRequest.delete(requestId);

  const expectedTotalChunks = chunks[0]?.totalChunks ?? 0;
  if (
    chunks.length === 0 ||
    expectedTotalChunks <= 0 ||
    chunks.length !== expectedTotalChunks
  ) {
    throw new Error(
      `Incomplete PDF transfer for "${pdfName}" (${chunks.length} of ${expectedTotalChunks} chunks received).`,
    );
  }

  for (const chunk of chunks) {
    tabBridgePort.postMessage(chunk);
  }
}

async function runWithProviderBridgeSession({
  provider,
  existingConversationUrl,
  session,
  onBeforeConnect,
  onBridgeMessage,
  onUnexpectedDisconnect,
  onSetupError,
  sendInitialMessages,
}: ProviderBridgeSessionOptions): Promise<void> {
  const releaseKeepAlive = acquireServiceWorkerKeepAlive();
  let tabBridgePort: chrome.runtime.Port | null = null;
  let isRequestSettled = false;

  const settleRequest = () => {
    if (isRequestSettled) return;
    isRequestSettled = true;
    if (tabBridgePort) {
      session.clearActiveBridgePortIfMatch(tabBridgePort);
    }
    releaseKeepAlive();
  };

  try {
    onBeforeConnect?.();

    const targetTab = await findOrCreateProviderTab(
      provider,
      existingConversationUrl,
    );
    if (targetTab.id === undefined) {
      throw new Error('Failed to open target AI web tab.');
    }

    const connectedPort = await connectToTabBridge(targetTab.id, provider);
    tabBridgePort = connectedPort;
    session.setActiveBridgePort(connectedPort);

    const settleAndDisconnect = () => {
      settleRequest();
      disconnectPortSafely(connectedPort);
    };

    connectedPort.onMessage.addListener((bridgeMessage: TabBridgeMessage) => {
      onBridgeMessage(bridgeMessage, settleAndDisconnect);
    });

    connectedPort.onDisconnect.addListener(() => {
      const runtimeError = chrome.runtime.lastError;
      const wasSettled = isRequestSettled;
      settleRequest();

      if (!wasSettled) {
        onUnexpectedDisconnect(runtimeError?.message);
      }
    });

    sendInitialMessages(connectedPort);
  } catch (error) {
    settleRequest();
    if (tabBridgePort) {
      disconnectPortSafely(tabBridgePort);
    }
    onSetupError(error);
  }
}

async function routeStartPromptRequest(
  payload: StartPromptPayload,
  session: PanelSessionContext,
): Promise<void> {
  const {
    requestId,
    provider,
    prompt,
    pdfName,
    shouldUploadPdf,
    existingConversationUrl,
  } = payload;

  await runWithProviderBridgeSession({
    provider,
    existingConversationUrl,
    session,
    onBeforeConnect: () => {
      session.forwardEventToPanel({ requestId, phase: 'opening-tab' });
    },
    onBridgeMessage: (bridgeMessage, settleAndDisconnect) => {
      if (bridgeMessage.type !== 'BRIDGE_EVENT') {
        return;
      }

      const isTerminalPhase =
        bridgeMessage.event.phase === 'completed' ||
        bridgeMessage.event.phase === 'error';

      session.forwardEventToPanel(bridgeMessage.event);

      if (isTerminalPhase) {
        settleAndDisconnect();
      }
    },
    onUnexpectedDisconnect: (runtimeErrorMessage) => {
      session.forwardEventToPanel({
        requestId,
        phase: 'error',
        errorMessage:
          runtimeErrorMessage ??
          'The AI web tab was closed or navigated away before finishing.',
      });
    },
    onSetupError: (error) => {
      session.pendingChunksByRequest.delete(requestId);
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Failed to route prompt to AI web tab.';
      session.forwardEventToPanel({ requestId, phase: 'error', errorMessage });
    },
    sendInitialMessages: (tabBridgePort) => {
      if (shouldUploadPdf) {
        forwardPdfChunksToBridge(
          tabBridgePort,
          session.pendingChunksByRequest,
          requestId,
          pdfName,
        );
      }

      tabBridgePort.postMessage({
        type: 'EXECUTE_PROMPT',
        requestId,
        fileName: pdfName,
        prompt,
        shouldUploadPdf,
      } satisfies TabBridgeMessage);
    },
  });
}

async function routeSyncConversationRequest(
  payload: SyncConversationPayload,
  session: PanelSessionContext,
): Promise<void> {
  const { requestId, provider, existingConversationUrl } = payload;

  await runWithProviderBridgeSession({
    provider,
    existingConversationUrl,
    session,
    onBridgeMessage: (bridgeMessage, settleAndDisconnect) => {
      if (
        bridgeMessage.type === 'CONVERSATION_SCRAPED' &&
        bridgeMessage.requestId === requestId
      ) {
        session.forwardEventToPanel(bridgeMessage);
        settleAndDisconnect();
      }
    },
    onUnexpectedDisconnect: (runtimeErrorMessage) => {
      session.forwardEventToPanel({
        type: 'CONVERSATION_SCRAPED',
        requestId,
        messages: [],
        conversationUrl: null,
        errorMessage:
          runtimeErrorMessage ??
          'The AI web tab was closed or navigated away before syncing finished.',
      });
    },
    onSetupError: (error) => {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Failed to sync conversation from AI web tab.';
      session.forwardEventToPanel({
        type: 'CONVERSATION_SCRAPED',
        requestId,
        messages: [],
        conversationUrl: null,
        errorMessage,
      });
    },
    sendInitialMessages: (tabBridgePort) => {
      tabBridgePort.postMessage({
        type: 'SCRAPE_CONVERSATION',
        requestId,
      } satisfies TabBridgeMessage);
    },
  });
}

export function handlePanelPortConnection(panelPort: chrome.runtime.Port): void {
  if (panelPort.name !== PANEL_PORT_NAME) {
    return;
  }

  const pendingChunksByRequest = new Map<string, PdfChunkEnvelope[]>();
  let activeBridgePort: chrome.runtime.Port | null = null;

  panelPort.onDisconnect.addListener(() => {
    void chrome.runtime.lastError;
    pendingChunksByRequest.clear();
    if (activeBridgePort) {
      disconnectPortSafely(activeBridgePort);
      activeBridgePort = null;
    }
  });

  const session: PanelSessionContext = {
    pendingChunksByRequest,
    setActiveBridgePort: (port) => {
      activeBridgePort = port;
    },
    clearActiveBridgePortIfMatch: (port) => {
      if (activeBridgePort === port) {
        activeBridgePort = null;
      }
    },
    forwardEventToPanel: (event) => {
      try {
        panelPort.postMessage(event);
      } catch {
        // Panel closed before event arrived.
      }
    },
  };

  panelPort.onMessage.addListener((message: PanelInboundMessage) => {
    if (message.type === 'KEEP_ALIVE_PING') {
      return;
    }

    if (message.type === 'PDF_CHUNK') {
      const chunks = pendingChunksByRequest.get(message.requestId) ?? [];
      chunks.push(message);
      pendingChunksByRequest.set(message.requestId, chunks);
      return;
    }

    if (message.type === 'START_PROMPT') {
      void routeStartPromptRequest(message.payload, session);
      return;
    }

    if (message.type === 'SYNC_CONVERSATION') {
      void routeSyncConversationRequest(message.payload, session);
    }
  });
}
