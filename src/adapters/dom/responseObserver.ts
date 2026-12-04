import type { ScrapedMessage } from '../../domain/types';
import {
  delay,
  DOM_POLL_INTERVAL_MS,
  queryFirstMatchingElements,
} from './domQuery';
import { extractSanitizedElementHtml } from './htmlExtractor';

const STREAM_STABILITY_WINDOW_MS = 2_000;
const STREAM_MAX_DURATION_MS = 180_000;
const SCREEN_READER_ONLY_SELECTOR =
  '.cdk-visually-hidden, .sr-only, .visually-hidden';

export interface StreamObserverOptions {
  previousMessageCount: number;
  getAssistantMessages: () => HTMLElement[];
  isGenerating: () => boolean;
  onChunk: (partialHtml: string) => void;
  stabilityWindowMs?: number;
  maxDurationMs?: number;
}

export async function observeStreamedResponse({
  previousMessageCount,
  getAssistantMessages,
  isGenerating,
  onChunk,
  stabilityWindowMs = STREAM_STABILITY_WINDOW_MS,
  maxDurationMs = STREAM_MAX_DURATION_MS,
}: StreamObserverOptions): Promise<string> {
  const deadline = Date.now() + maxDurationMs;
  let lastObservedHtml = '';
  let lastChangedAt = Date.now();
  let hasSeenNewMessage = false;

  while (Date.now() < deadline) {
    await delay(DOM_POLL_INTERVAL_MS);

    const messages = getAssistantMessages();
    const generating = isGenerating();

    if (messages.length > previousMessageCount) {
      hasSeenNewMessage = true;
      const latestElement = messages[messages.length - 1];
      const currentHtml = extractSanitizedElementHtml(latestElement);

      if (currentHtml && currentHtml !== lastObservedHtml) {
        lastObservedHtml = currentHtml;
        lastChangedAt = Date.now();
        onChunk(currentHtml);
      }
    }

    const timeSinceLastChange = Date.now() - lastChangedAt;
    if (
      hasSeenNewMessage &&
      lastObservedHtml &&
      !generating &&
      timeSinceLastChange >= stabilityWindowMs
    ) {
      return lastObservedHtml;
    }
  }

  if (lastObservedHtml) {
    return lastObservedHtml;
  }

  throw new Error(
    'Timed out waiting for the AI response. Check the AI tab to verify your session.',
  );
}

export interface ConversationTurnSelectors {
  userTurnSelectors: readonly string[];
  userTextSelectors?: readonly string[];
  assistantTurnSelectors: readonly string[];
  assistantTextSelectors?: readonly string[];
}

function extractVisibleElementText(element: HTMLElement): string {
  if (!element.querySelector(SCREEN_READER_ONLY_SELECTOR)) {
    return (element.innerText || element.textContent || '').trim();
  }

  const clone = element.cloneNode(true) as HTMLElement;
  for (const hiddenNode of clone.querySelectorAll(SCREEN_READER_ONLY_SELECTOR)) {
    hiddenNode.remove();
  }
  return (clone.textContent ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractTurnText(
  turnElement: HTMLElement,
  textSelectors?: readonly string[],
): string {
  if (textSelectors && textSelectors.length > 0) {
    const textElements = queryFirstMatchingElements(textSelectors, turnElement);
    if (textElements.length > 0) {
      const joinedText = textElements
        .map(extractVisibleElementText)
        .filter((text) => text.length > 0)
        .join('\n')
        .trim();
      if (joinedText) {
        return joinedText;
      }
    }
  }
  return extractVisibleElementText(turnElement);
}

function extractTurnHtml(
  turnElement: HTMLElement,
  textSelectors?: readonly string[],
): string {
  if (textSelectors && textSelectors.length > 0) {
    const contentElements = queryFirstMatchingElements(
      textSelectors,
      turnElement,
    );
    if (contentElements.length > 0) {
      const joinedHtml = contentElements
        .map(extractSanitizedElementHtml)
        .filter((html) => html.length > 0)
        .join('\n')
        .trim();
      if (joinedHtml) {
        return joinedHtml;
      }
    }
  }
  return extractSanitizedElementHtml(turnElement);
}

export function scrapeOrderedConversationTurns({
  userTurnSelectors,
  userTextSelectors,
  assistantTurnSelectors,
  assistantTextSelectors,
}: ConversationTurnSelectors): ScrapedMessage[] {
  const userElements = queryFirstMatchingElements(userTurnSelectors);
  const assistantElements = queryFirstMatchingElements(assistantTurnSelectors);

  const taggedElements: Array<{
    role: 'user' | 'assistant';
    element: HTMLElement;
  }> = [
    ...userElements.map((element) => ({ role: 'user' as const, element })),
    ...assistantElements.map((element) => ({
      role: 'assistant' as const,
      element,
    })),
  ];

  taggedElements.sort((left, right) => {
    if (left.element === right.element) {
      return 0;
    }
    const position = left.element.compareDocumentPosition(right.element);
    if (position & Node.DOCUMENT_POSITION_FOLLOWING) {
      return -1;
    }
    if (position & Node.DOCUMENT_POSITION_PRECEDING) {
      return 1;
    }
    return 0;
  });

  const scrapedMessages: ScrapedMessage[] = [];
  for (const { role, element } of taggedElements) {
    if (role === 'assistant') {
      const content = extractTurnHtml(element, assistantTextSelectors);
      if (content.length > 0) {
        scrapedMessages.push({ role, content, contentFormat: 'html' });
      }
      continue;
    }

    const content = extractTurnText(element, userTextSelectors);
    if (content.length > 0) {
      scrapedMessages.push({ role, content, contentFormat: 'plain' });
    }
  }

  return scrapedMessages;
}
