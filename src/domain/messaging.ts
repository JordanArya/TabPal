import type {
  PromptStreamEvent,
  ProviderId,
  ScrapedMessage,
} from './types';

export const PDF_TRANSFER_CHUNK_SIZE_BYTES = 1024 * 1024;
export const BRIDGE_PORT_NAME = 'tabpal-ai-bridge';
export const PANEL_PORT_NAME = 'tabpal-sidepanel-stream';

export interface StartPromptPayload {
  requestId: string;
  provider: ProviderId;
  prompt: string;
  pdfHash: string;
  pdfName: string;
  pdfUrl: string;
  shouldUploadPdf: boolean;
  existingConversationUrl: string | null;
}

export interface SyncConversationPayload {
  requestId: string;
  provider: ProviderId;
  existingConversationUrl: string;
}

export interface PdfChunkEnvelope {
  type: 'PDF_CHUNK';
  requestId: string;
  chunkIndex: number;
  totalChunks: number;
  base64Chunk: string;
}

export interface ExecutePromptEnvelope {
  type: 'EXECUTE_PROMPT';
  requestId: string;
  fileName: string;
  prompt: string;
  shouldUploadPdf: boolean;
}

export interface BridgeEventEnvelope {
  type: 'BRIDGE_EVENT';
  event: PromptStreamEvent;
}

export interface ScrapeConversationEnvelope {
  type: 'SCRAPE_CONVERSATION';
  requestId: string;
}

export interface ConversationScrapedEnvelope {
  type: 'CONVERSATION_SCRAPED';
  requestId: string;
  messages: ScrapedMessage[];
  conversationUrl: string | null;
  errorMessage?: string;
}

export type TabBridgeMessage =
  | PdfChunkEnvelope
  | ExecutePromptEnvelope
  | BridgeEventEnvelope
  | ScrapeConversationEnvelope
  | ConversationScrapedEnvelope;

export type PanelInboundMessage =
  | PdfChunkEnvelope
  | { type: 'KEEP_ALIVE_PING' }
  | { type: 'START_PROMPT'; payload: StartPromptPayload }
  | { type: 'SYNC_CONVERSATION'; payload: SyncConversationPayload };

export type PanelOutboundMessage = PromptStreamEvent | ConversationScrapedEnvelope;
