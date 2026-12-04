import type { ProviderId, ScrapedMessage } from '../domain/types';

export interface WebAIAdapter {
  readonly id: ProviderId;
  waitUntilReady(timeoutMs?: number): Promise<void>;
  attachPdf(file: File): Promise<void>;
  setPromptAndSubmit(prompt: string): Promise<void>;
  getConversationUrl(): string | null;
  getAssistantMessageCount(): number;
  scrapeConversationMessages(): ScrapedMessage[];
  streamLatestResponse(
    previousMessageCount: number,
    onChunk: (partialHtml: string) => void,
  ): Promise<string>;
}

export interface WebAIProviderSelectors {
  readonly composer: readonly string[];
  readonly fileInput: readonly string[];
  readonly composerContainer: readonly string[];
  readonly dropTarget: readonly string[];
  readonly attachmentIndicator: readonly string[];
  readonly uploadSpinner: readonly string[];
  readonly sendButton: readonly string[];
  readonly userTurn: readonly string[];
  readonly userText?: readonly string[];
  readonly assistantResponse: readonly string[];
  readonly assistantText?: readonly string[];
  readonly stopButton: readonly string[];
}
