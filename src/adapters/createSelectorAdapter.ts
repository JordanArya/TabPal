import { extractConversationUrl } from '../domain/providers';
import type { ProviderId, ScrapedMessage } from '../domain/types';
import {
  populateComposerInput,
  waitAndClickSendButton,
} from './dom/composerInteraction';
import {
  delay,
  queryFirstMatchingElements,
  queryFirstVisible,
  waitForAnyElement,
} from './dom/domQuery';
import { attachFileToPage } from './dom/fileAttachment';
import {
  observeStreamedResponse,
  scrapeOrderedConversationTurns,
} from './dom/responseObserver';
import type { WebAIAdapter, WebAIProviderSelectors } from './types';

const POST_INPUT_SUBMIT_DELAY_MS = 300;

export function createSelectorBasedAdapter(
  id: ProviderId,
  selectors: WebAIProviderSelectors,
): WebAIAdapter {
  const getAssistantResponseElements = (): HTMLElement[] =>
    queryFirstMatchingElements<HTMLElement>(selectors.assistantResponse);

  return {
    id,

    async waitUntilReady(timeoutMs?: number): Promise<void> {
      await waitForAnyElement(selectors.composer, timeoutMs);
    },

    async attachPdf(file: File): Promise<void> {
      await attachFileToPage({
        file,
        fileInputSelectors: selectors.fileInput,
        composerSelectors: selectors.composer,
        dropTargetSelectors: selectors.dropTarget,
        composerContainerSelectors: selectors.composerContainer,
        attachmentIndicatorSelectors: selectors.attachmentIndicator,
        uploadSpinnerSelectors: selectors.uploadSpinner,
      });
    },

    async setPromptAndSubmit(prompt: string): Promise<void> {
      const editor = await waitForAnyElement(selectors.composer);
      await populateComposerInput(editor, prompt);
      await delay(POST_INPUT_SUBMIT_DELAY_MS);
      await waitAndClickSendButton(selectors.sendButton, editor);
    },

    getConversationUrl(): string | null {
      return extractConversationUrl(id, window.location.href);
    },

    getAssistantMessageCount(): number {
      return getAssistantResponseElements().length;
    },

    scrapeConversationMessages(): ScrapedMessage[] {
      return scrapeOrderedConversationTurns({
        userTurnSelectors: selectors.userTurn,
        userTextSelectors: selectors.userText,
        assistantTurnSelectors: selectors.assistantResponse,
        assistantTextSelectors: selectors.assistantText,
      });
    },

    async streamLatestResponse(
      previousMessageCount: number,
      onChunk: (partialHtml: string) => void,
    ): Promise<string> {
      return observeStreamedResponse({
        previousMessageCount,
        getAssistantMessages: getAssistantResponseElements,
        isGenerating: () => queryFirstVisible(selectors.stopButton) !== null,
        onChunk,
      });
    },
  };
}
