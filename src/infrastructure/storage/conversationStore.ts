import { DEFAULT_PROVIDER_ID } from '../../domain/providers';
import type { ChatMessage, PdfConversation, ProviderId } from '../../domain/types';

const CONVERSATION_KEY_PREFIX = 'tabpal:conversation:';
const SELECTED_PROVIDER_KEY = 'tabpal:selected-provider';
const LAST_PROVIDER_URL_KEY_PREFIX = 'tabpal:provider-base-url:';

function buildConversationStorageKey(
  pdfHash: string,
  provider: ProviderId,
): string {
  return `${CONVERSATION_KEY_PREFIX}${pdfHash}:${provider}`;
}

export async function getConversation(
  pdfHash: string,
  provider: ProviderId,
): Promise<PdfConversation | null> {
  const storageKey = buildConversationStorageKey(pdfHash, provider);
  const stored = await chrome.storage.local.get(storageKey);
  const conversation = stored[storageKey] as PdfConversation | undefined;
  return conversation ?? null;
}

export async function saveConversation(
  conversation: PdfConversation,
): Promise<void> {
  const storageKey = buildConversationStorageKey(
    conversation.pdfHash,
    conversation.provider,
  );
  await chrome.storage.local.set({ [storageKey]: conversation });
}

export async function upsertConversationMessages(params: {
  pdfHash: string;
  pdfName: string;
  pdfUrl: string;
  provider: ProviderId;
  messages: ChatMessage[];
  conversationUrl?: string | null;
  isPdfUploaded?: boolean;
}): Promise<PdfConversation> {
  const existing = await getConversation(params.pdfHash, params.provider);
  const updated: PdfConversation = {
    pdfHash: params.pdfHash,
    pdfName: params.pdfName,
    pdfUrl: params.pdfUrl,
    provider: params.provider,
    conversationUrl:
      params.conversationUrl !== undefined
        ? params.conversationUrl
        : (existing?.conversationUrl ?? null),
    isPdfUploaded:
      params.isPdfUploaded !== undefined
        ? params.isPdfUploaded
        : (existing?.isPdfUploaded ?? false),
    messages: params.messages,
    updatedAt: Date.now(),
  };

  await saveConversation(updated);
  return updated;
}

export async function deleteConversation(
  pdfHash: string,
  provider: ProviderId,
): Promise<void> {
  const storageKey = buildConversationStorageKey(pdfHash, provider);
  await chrome.storage.local.remove(storageKey);
}

export async function getSelectedProvider(): Promise<ProviderId> {
  const stored = await chrome.storage.local.get(SELECTED_PROVIDER_KEY);
  const provider = stored[SELECTED_PROVIDER_KEY] as ProviderId | undefined;
  return provider ?? DEFAULT_PROVIDER_ID;
}

export async function setSelectedProvider(provider: ProviderId): Promise<void> {
  await chrome.storage.local.set({ [SELECTED_PROVIDER_KEY]: provider });
}

export async function getLastProviderBaseUrl(
  provider: ProviderId,
): Promise<string | null> {
  const storageKey = `${LAST_PROVIDER_URL_KEY_PREFIX}${provider}`;
  const stored = await chrome.storage.local.get(storageKey);
  const savedUrl = stored[storageKey] as string | undefined;
  return savedUrl ?? null;
}

export async function setLastProviderBaseUrl(
  provider: ProviderId,
  baseUrl: string,
): Promise<void> {
  const storageKey = `${LAST_PROVIDER_URL_KEY_PREFIX}${provider}`;
  await chrome.storage.local.set({ [storageKey]: baseUrl });
}
