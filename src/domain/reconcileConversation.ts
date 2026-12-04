import type { ChatMessage, ScrapedMessage } from './types';

export interface ConversationReconciliationResult {
  messages: ChatMessage[];
  didChange: boolean;
  firstMismatchIndex: number | null;
}

function normalizeComparableContent(content: string): string {
  return content
    .replace(/<[^>]+>/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasSameTurnText(
  storedMessage: ChatMessage,
  scrapedMessage: ScrapedMessage,
): boolean {
  if (storedMessage.role !== scrapedMessage.role) {
    return false;
  }
  return (
    normalizeComparableContent(storedMessage.content) ===
    normalizeComparableContent(scrapedMessage.content)
  );
}

function isSameConversationTurn(
  storedMessage: ChatMessage,
  scrapedMessage: ScrapedMessage,
): boolean {
  if (!hasSameTurnText(storedMessage, scrapedMessage)) {
    return false;
  }
  return storedMessage.contentFormat === scrapedMessage.contentFormat;
}

function findFirstMismatchIndex(
  storedMessages: readonly ChatMessage[],
  scrapedMessages: readonly ScrapedMessage[],
): number | null {
  const sharedLength = Math.min(storedMessages.length, scrapedMessages.length);
  for (let index = 0; index < sharedLength; index += 1) {
    if (!isSameConversationTurn(storedMessages[index], scrapedMessages[index])) {
      return index;
    }
  }

  if (storedMessages.length !== scrapedMessages.length) {
    return sharedLength;
  }

  return null;
}

export function reconcileConversationMessages(
  storedMessages: ChatMessage[],
  scrapedMessages: ScrapedMessage[],
): ConversationReconciliationResult {
  if (scrapedMessages.length === 0) {
    return {
      messages: storedMessages,
      didChange: false,
      firstMismatchIndex: null,
    };
  }

  const firstMismatchIndex = findFirstMismatchIndex(
    storedMessages,
    scrapedMessages,
  );
  if (firstMismatchIndex === null) {
    return {
      messages: storedMessages,
      didChange: false,
      firstMismatchIndex: null,
    };
  }

  const matchingPrefix = storedMessages.slice(0, firstMismatchIndex);
  const unmatchedStoredTail = storedMessages.slice(firstMismatchIndex);
  const consumedStoredIndices = new Set<number>();
  const baseTimestamp = Date.now();

  const reconciledTail: ChatMessage[] = scrapedMessages
    .slice(firstMismatchIndex)
    .map((scrapedMessage, offset) => {
      const reusableIndex = unmatchedStoredTail.findIndex(
        (candidate, candidateIndex) =>
          !consumedStoredIndices.has(candidateIndex) &&
          hasSameTurnText(candidate, scrapedMessage),
      );

      if (reusableIndex !== -1) {
        consumedStoredIndices.add(reusableIndex);
        const existingMessage = unmatchedStoredTail[reusableIndex];
        return {
          ...existingMessage,
          content: scrapedMessage.content,
          contentFormat: scrapedMessage.contentFormat,
        };
      }

      return {
        id: crypto.randomUUID(),
        role: scrapedMessage.role,
        content: scrapedMessage.content,
        contentFormat: scrapedMessage.contentFormat,
        timestamp: baseTimestamp + offset,
      };
    });

  return {
    messages: [...matchingPrefix, ...reconciledTail],
    didChange: true,
    firstMismatchIndex,
  };
}
