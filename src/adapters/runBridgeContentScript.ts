import { decodeBase64ChunksToFile } from '../domain/chunkTransfer';
import {
  BRIDGE_PORT_NAME,
  type ConversationScrapedEnvelope,
  type TabBridgeMessage,
} from '../domain/messaging';
import type { PromptStreamEvent, ScrapedMessage } from '../domain/types';
import { delay } from './dom/domQuery';
import type { WebAIAdapter } from './types';

interface ChunkAssemblyBuffer {
  totalChunks: number;
  chunks: Array<string | undefined>;
}

const BRIDGE_REGISTRATION_FLAG = '__tabpalWebAIBridgeRegistered';
const MAX_PDF_CHUNKS = 100;
const SCRAPE_WAIT_TIMEOUT_MS = 5_000;
const SCRAPE_POLL_INTERVAL_MS = 250;
const SCRAPE_SETTLE_DELAY_MS = 300;

async function waitForScrapedConversation(
  adapter: WebAIAdapter,
): Promise<ScrapedMessage[]> {
  const deadline = Date.now() + SCRAPE_WAIT_TIMEOUT_MS;
  let scraped = adapter.scrapeConversationMessages();
  while (scraped.length === 0 && Date.now() < deadline) {
    await delay(SCRAPE_POLL_INTERVAL_MS);
    scraped = adapter.scrapeConversationMessages();
  }
  if (scraped.length > 0) {
    await delay(SCRAPE_SETTLE_DELAY_MS);
    return adapter.scrapeConversationMessages();
  }
  return scraped;
}

function markBridgeRegistered(adapterId: string): boolean {
  const globalRegistry = globalThis as Record<string, unknown>;
  const registrationKey = `${BRIDGE_REGISTRATION_FLAG}:${adapterId}`;
  if (globalRegistry[registrationKey]) {
    return false;
  }
  globalRegistry[registrationKey] = true;
  return true;
}

export function registerWebAIBridge(adapter: WebAIAdapter): void {
  if (!markBridgeRegistered(adapter.id)) {
    return;
  }

  chrome.runtime.onConnect.addListener((port) => {
    if (
      port.name !== BRIDGE_PORT_NAME ||
      port.sender?.id !== chrome.runtime.id
    ) {
      return;
    }

    const pendingChunksByRequest = new Map<string, ChunkAssemblyBuffer>();
    let isPortConnected = true;

    port.onDisconnect.addListener(() => {
      isPortConnected = false;
      pendingChunksByRequest.clear();
    });

    const emitEvent = (event: PromptStreamEvent) => {
      if (!isPortConnected) {
        return;
      }
      try {
        port.postMessage({
          type: 'BRIDGE_EVENT',
          event,
        } satisfies TabBridgeMessage);
      } catch {
        isPortConnected = false;
      }
    };

    const emitScrapedConversation = (
      envelope: Omit<ConversationScrapedEnvelope, 'type'>,
    ) => {
      if (!isPortConnected) {
        return;
      }
      try {
        port.postMessage({
          type: 'CONVERSATION_SCRAPED',
          ...envelope,
        } satisfies TabBridgeMessage);
      } catch {
        isPortConnected = false;
      }
    };

    port.onMessage.addListener((message: TabBridgeMessage) => {
      if (message.type === 'PDF_CHUNK') {
        if (
          !Number.isInteger(message.totalChunks) ||
          message.totalChunks <= 0 ||
          message.totalChunks > MAX_PDF_CHUNKS ||
          !Number.isInteger(message.chunkIndex) ||
          message.chunkIndex < 0 ||
          message.chunkIndex >= message.totalChunks
        ) {
          return;
        }
        const existingBuffer = pendingChunksByRequest.get(message.requestId);
        const assemblyBuffer: ChunkAssemblyBuffer = existingBuffer ?? {
          totalChunks: message.totalChunks,
          chunks: new Array<string | undefined>(message.totalChunks),
        };
        assemblyBuffer.totalChunks = message.totalChunks;
        assemblyBuffer.chunks[message.chunkIndex] = message.base64Chunk;
        pendingChunksByRequest.set(message.requestId, assemblyBuffer);
        return;
      }

      if (message.type === 'EXECUTE_PROMPT') {
        void (async () => {
          const { requestId, fileName, prompt, shouldUploadPdf } = message;
          try {
            await adapter.waitUntilReady();

            if (shouldUploadPdf) {
              emitEvent({ requestId, phase: 'uploading-pdf' });
              const assemblyBuffer = pendingChunksByRequest.get(requestId);
              pendingChunksByRequest.delete(requestId);
              if (!assemblyBuffer) {
                throw new Error(
                  `No PDF data arrived for "${fileName}". Please retry sending your prompt.`,
                );
              }
              const pdfFile = decodeBase64ChunksToFile(
                assemblyBuffer.chunks,
                fileName,
                assemblyBuffer.totalChunks,
              );
              await adapter.attachPdf(pdfFile);
            }

            const previousMessageCount = adapter.getAssistantMessageCount();
            emitEvent({ requestId, phase: 'sending-prompt' });
            await adapter.setPromptAndSubmit(prompt);

            const finalContent = await adapter.streamLatestResponse(
              previousMessageCount,
              (partialContent) => {
                emitEvent({
                  requestId,
                  phase: 'streaming',
                  partialContent,
                  conversationUrl: adapter.getConversationUrl(),
                });
              },
            );

            emitEvent({
              requestId,
              phase: 'completed',
              finalContent,
              scrapedMessages: adapter.scrapeConversationMessages(),
              conversationUrl: adapter.getConversationUrl(),
            });
          } catch (error) {
            const errorMessage =
              error instanceof Error
                ? error.message
                : 'Unexpected error communicating with the AI web tab.';
            emitEvent({ requestId, phase: 'error', errorMessage });
          } finally {
            pendingChunksByRequest.delete(requestId);
          }
        })();
        return;
      }

      if (message.type === 'SCRAPE_CONVERSATION') {
        void (async () => {
          const { requestId } = message;
          try {
            await adapter.waitUntilReady();
            const messages = await waitForScrapedConversation(adapter);
            emitScrapedConversation({
              requestId,
              messages,
              conversationUrl: adapter.getConversationUrl(),
            });
          } catch (error) {
            const errorMessage =
              error instanceof Error
                ? error.message
                : 'Unexpected error syncing conversation from the AI web tab.';
            emitScrapedConversation({
              requestId,
              messages: [],
              conversationUrl: adapter.getConversationUrl(),
              errorMessage,
            });
          }
        })();
      }
    });
  });
}
