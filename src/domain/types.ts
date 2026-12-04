export type ProviderId = 'gemini' | 'chatgpt' | 'claude';

export interface ProviderDefinition {
  readonly id: ProviderId;
  readonly label: string;
  readonly host: string;
  readonly baseUrl: string;
  readonly originPattern: string;
  readonly newChatPattern: RegExp;
  readonly conversationPattern: RegExp;
  readonly extractNewChatUrl: (openTabUrl: string) => string;
}

export type MessageContentFormat = 'html' | 'markdown' | 'plain';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  contentFormat?: MessageContentFormat;
  timestamp: number;
}

export interface ScrapedMessage {
  role: 'user' | 'assistant';
  content: string;
  contentFormat?: MessageContentFormat;
}

export interface PdfConversation {
  pdfHash: string;
  pdfName: string;
  pdfUrl: string;
  provider: ProviderId;
  conversationUrl: string | null;
  isPdfUploaded: boolean;
  messages: ChatMessage[];
  updatedAt: number;
}

export interface LoadedPdfDocument {
  hash: string;
  fileName: string;
  sourceUrl: string;
  sourceKind: 'active-tab' | 'local-upload';
  sizeBytes: number;
  bytes: ArrayBuffer;
}

export interface PendingTabPdf {
  url: string;
  fileName: string;
  displayOrigin: string;
}

export type PromptStatusPhase =
  | 'opening-tab'
  | 'uploading-pdf'
  | 'sending-prompt'
  | 'streaming'
  | 'completed'
  | 'error';

export interface PromptStreamEvent {
  requestId: string;
  phase: PromptStatusPhase;
  partialContent?: string;
  finalContent?: string;
  scrapedMessages?: ScrapedMessage[];
  conversationUrl?: string | null;
  errorMessage?: string;
}
