import { extractConversationUrl, PROVIDERS } from '../../domain/providers';
import type { ProviderId } from '../../domain/types';

export async function getActiveTabUrl(): Promise<string | undefined> {
  const [activeTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });
  return activeTab?.url;
}

export function subscribeToActiveTabChanges(onChange: () => void): () => void {
  const handleTabActivated = () => {
    onChange();
  };

  const handleTabUpdated = (
    _tabId: number,
    changeInfo: chrome.tabs.TabChangeInfo,
    tab: chrome.tabs.Tab,
  ) => {
    if (tab.active && changeInfo.status === 'complete') {
      onChange();
    }
  };

  chrome.tabs.onActivated.addListener(handleTabActivated);
  chrome.tabs.onUpdated.addListener(handleTabUpdated);

  return () => {
    chrome.tabs.onActivated.removeListener(handleTabActivated);
    chrome.tabs.onUpdated.removeListener(handleTabUpdated);
  };
}

export async function openOrFocusProviderConversationTab(
  provider: ProviderId,
  conversationUrl: string | null | undefined,
): Promise<void> {
  const providerConfig = PROVIDERS[provider];
  const savedConversationUrl = extractConversationUrl(
    provider,
    conversationUrl ?? undefined,
  );
  const openProviderTabs = await chrome.tabs.query({
    url: providerConfig.originPattern,
  });

  const exactMatch = savedConversationUrl
    ? openProviderTabs.find(
        (tab) => tab.id !== undefined && tab.url?.startsWith(savedConversationUrl),
      )
    : undefined;
  const tabToFocus =
    exactMatch ?? openProviderTabs.find((tab) => tab.id !== undefined);

  if (tabToFocus?.id !== undefined) {
    const shouldNavigate = Boolean(
      savedConversationUrl && !tabToFocus.url?.startsWith(savedConversationUrl),
    );
    await chrome.tabs.update(tabToFocus.id, {
      active: true,
      autoDiscardable: false,
      ...(shouldNavigate && savedConversationUrl
        ? { url: savedConversationUrl }
        : {}),
    });
    if (tabToFocus.windowId !== undefined) {
      await chrome.windows.update(tabToFocus.windowId, { focused: true });
    }
    return;
  }

  await chrome.tabs.create({
    url: savedConversationUrl ?? providerConfig.baseUrl,
    active: true,
  });
}
