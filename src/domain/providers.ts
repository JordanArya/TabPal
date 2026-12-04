import type { ProviderDefinition, ProviderId } from './types';

export const PROVIDERS: Record<ProviderId, ProviderDefinition> = {
  gemini: {
    id: 'gemini',
    label: 'Gemini',
    host: 'gemini.google.com',
    baseUrl: 'https://gemini.google.com/app',
    originPattern: 'https://gemini.google.com/*',
    newChatPattern:
      /^https:\/\/gemini\.google\.com(?:\/u\/\d+)?(?:\/app)?\/?(?:\?.*)?$/i,
    conversationPattern:
      /^https:\/\/gemini\.google\.com(?:\/u\/\d+)?\/app\/(?:c\/)?[a-zA-Z0-9_-]+/i,
    extractNewChatUrl: (openTabUrl: string) => {
      const accountOriginMatch = openTabUrl.match(
        /^(https:\/\/gemini\.google\.com(?:\/u\/\d+)?)/i,
      );
      return accountOriginMatch
        ? `${accountOriginMatch[1]}/app`
        : 'https://gemini.google.com/app';
    },
  },
  chatgpt: {
    id: 'chatgpt',
    label: 'ChatGPT',
    host: 'chatgpt.com',
    baseUrl: 'https://chatgpt.com/',
    originPattern: 'https://chatgpt.com/*',
    newChatPattern:
      /^https:\/\/chatgpt\.com(?:\/g\/g-[a-zA-Z0-9_-]+)?\/?(?:\?.*)?$/i,
    conversationPattern:
      /^https:\/\/chatgpt\.com(?:\/g\/g-[a-zA-Z0-9_-]+)?\/c\/[a-zA-Z0-9-]+/i,
    extractNewChatUrl: (openTabUrl: string) => {
      const customGptMatch = openTabUrl.match(
        /^(https:\/\/chatgpt\.com\/g\/g-[a-zA-Z0-9_-]+)/i,
      );
      return customGptMatch ? customGptMatch[1] : 'https://chatgpt.com/';
    },
  },
  claude: {
    id: 'claude',
    label: 'Claude',
    host: 'claude.ai',
    baseUrl: 'https://claude.ai/new',
    originPattern: 'https://claude.ai/*',
    newChatPattern:
      /^https:\/\/claude\.ai(?:\/new|\/project\/[a-zA-Z0-9-]+)?\/?(?:\?.*)?$/i,
    conversationPattern: /^https:\/\/claude\.ai\/chat\/[a-zA-Z0-9-]+/i,
    extractNewChatUrl: () => 'https://claude.ai/new',
  },
};

export const PROVIDER_LIST: readonly ProviderDefinition[] = [
  PROVIDERS.gemini,
  PROVIDERS.chatgpt,
  PROVIDERS.claude,
];

export const DEFAULT_PROVIDER_ID: ProviderId = 'gemini';

export const PROVIDER_ORIGIN_PATTERNS: ReadonlySet<string> = new Set(
  PROVIDER_LIST.map((provider) => provider.originPattern),
);

const PROVIDER_HOSTS: ReadonlySet<string> = new Set(
  PROVIDER_LIST.map((provider) => provider.host),
);

export function isProviderWebUrl(url: string): boolean {
  try {
    return PROVIDER_HOSTS.has(new URL(url).hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function isNewChatUrl(
  provider: ProviderId,
  url: string | undefined,
): boolean {
  if (!url) return false;
  return PROVIDERS[provider].newChatPattern.test(url);
}

export function extractConversationUrl(
  provider: ProviderId,
  url: string | undefined,
): string | null {
  if (!url) return null;
  const match = url.match(PROVIDERS[provider].conversationPattern);
  return match ? match[0] : null;
}

export function isMatchingConversationUrl(
  provider: ProviderId,
  tabUrl: string | undefined,
  savedConversationUrl: string,
): boolean {
  if (!tabUrl) return false;
  const tabConversation = extractConversationUrl(provider, tabUrl);
  const savedConversation =
    extractConversationUrl(provider, savedConversationUrl) ?? savedConversationUrl;
  return tabConversation !== null && tabConversation === savedConversation;
}
