import { encodeBytesToBase64Chunks } from '../../domain/chunkTransfer';
import {
  PANEL_PORT_NAME,
  type ConversationScrapedEnvelope,
  type PanelInboundMessage,
  type PdfChunkEnvelope,
  type StartPromptPayload,
  type SyncConversationPayload,
} from '../../domain/messaging';
import type { PromptStreamEvent } from '../../domain/types';

const PORT_KEEP_ALIVE_INTERVAL_MS = 20_000;

export interface BridgeConnectionHandle {
  disconnect: () => void;
}

export interface StreamPromptRequest {
  payload: StartPromptPayload;
  pdfBytes?: ArrayBuffer;
  onEvent: (event: PromptStreamEvent) => void;
  onDisconnectError: (errorMessage: string) => void;
}

export interface SyncConversationRequest {
  payload: SyncConversationPayload;
  onResult: (result: ConversationScrapedEnvelope) => void;
  onDisconnectError: (errorMessage: string) => void;
}

function startPortKeepAlive(port: chrome.runtime.Port): () => void {
  const intervalId = window.setInterval(() => {
    try {
      port.postMessage({ type: 'KEEP_ALIVE_PING' } satisfies PanelInboundMessage);
    } catch {
      window.clearInterval(intervalId);
    }
  }, PORT_KEEP_ALIVE_INTERVAL_MS);

  return () => {
    window.clearInterval(intervalId);
  };
}

function disconnectPortSafely(port: chrome.runtime.Port): void {
  try {
    port.disconnect();
  } catch {
    // Port was already disconnected.
  }
}

export function openPromptStreamSession({
  payload,
  pdfBytes,
  onEvent,
  onDisconnectError,
}: StreamPromptRequest): BridgeConnectionHandle {
  const port = chrome.runtime.connect({ name: PANEL_PORT_NAME });
  const stopKeepAlive = startPortKeepAlive(port);
  let isSettled = false;

  const cleanup = () => {
    stopKeepAlive();
    disconnectPortSafely(port);
  };

  port.onDisconnect.addListener(() => {
    stopKeepAlive();
    if (!isSettled) {
      isSettled = true;
      const runtimeError = chrome.runtime.lastError;
      onDisconnectError(
        runtimeError?.message ??
          'Connection to the background bridge was lost. Please retry.',
      );
    }
  });

  port.onMessage.addListener((event: PromptStreamEvent) => {
    if (event.requestId !== payload.requestId) {
      return;
    }

    const isTerminalPhase =
      event.phase === 'completed' || event.phase === 'error';
    if (isTerminalPhase) {
      isSettled = true;
    }

    onEvent(event);

    if (isTerminalPhase) {
      cleanup();
    }
  });

  if (payload.shouldUploadPdf && pdfBytes) {
    const chunks = encodeBytesToBase64Chunks(pdfBytes);
    for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex += 1) {
      const chunkEnvelope: PdfChunkEnvelope = {
        type: 'PDF_CHUNK',
        requestId: payload.requestId,
        chunkIndex,
        totalChunks: chunks.length,
        base64Chunk: chunks[chunkIndex],
      };
      port.postMessage(chunkEnvelope);
    }
  }

  port.postMessage({
    type: 'START_PROMPT',
    payload,
  } satisfies PanelInboundMessage);

  return {
    disconnect: () => {
      isSettled = true;
      cleanup();
    },
  };
}

export function openConversationSyncSession({
  payload,
  onResult,
  onDisconnectError,
}: SyncConversationRequest): BridgeConnectionHandle {
  const port = chrome.runtime.connect({ name: PANEL_PORT_NAME });
  const stopKeepAlive = startPortKeepAlive(port);
  let isSettled = false;

  const cleanup = () => {
    stopKeepAlive();
    disconnectPortSafely(port);
  };

  port.onDisconnect.addListener(() => {
    stopKeepAlive();
    if (!isSettled) {
      isSettled = true;
      const runtimeError = chrome.runtime.lastError;
      onDisconnectError(
        runtimeError?.message ??
          'Connection to the background bridge was lost while syncing.',
      );
    }
  });

  port.onMessage.addListener((message: ConversationScrapedEnvelope) => {
    if (
      message.type !== 'CONVERSATION_SCRAPED' ||
      message.requestId !== payload.requestId
    ) {
      return;
    }

    isSettled = true;
    onResult(message);
    cleanup();
  });

  port.postMessage({
    type: 'SYNC_CONVERSATION',
    payload,
  } satisfies PanelInboundMessage);

  return {
    disconnect: () => {
      isSettled = true;
      cleanup();
    },
  };
}
