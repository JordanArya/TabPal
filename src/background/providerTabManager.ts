import {
  isMatchingConversationUrl,
  isNewChatUrl,
  PROVIDERS,
} from '../domain/providers';
import type { ProviderId } from '../domain/types';
import {
  getLastProviderBaseUrl,
  setLastProviderBaseUrl,
} from '../infrastructure/storage/conversationStore';

const TAB_LOAD_TIMEOUT_MS = 25_000;

function extractUrlOrigin(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

function isTabReadyForOrigin(
  tab: chrome.tabs.Tab,
  expectedOrigin: string | null,
): boolean {
  if (
    tab.discarded ||
    tab.status !== 'complete' ||
    !tab.url ||
    tab.url === 'about:blank'
  ) {
    return false;
  }
  if (!expectedOrigin) {
    return true;
  }
  return extractUrlOrigin(tab.url) === expectedOrigin;
}

export async function preventTabAutoDiscard(tabId: number): Promise<void> {
  try {
    await chrome.tabs.update(tabId, { autoDiscardable: false });
  } catch {
    // Ignore if the browser does not allow changing autoDiscardable on this tab.
  }
}

async function ensureTabAwakeAndLoaded(
  tab: chrome.tabs.Tab,
  expectedUrl?: string,
): Promise<chrome.tabs.Tab> {
  if (tab.id === undefined) {
    return tab;
  }

  await preventTabAutoDiscard(tab.id);

  if (tab.discarded) {
    await chrome.tabs.reload(tab.id);
    await waitForTabComplete(tab.id, expectedUrl ?? tab.url);
    return chrome.tabs.get(tab.id);
  }

  if (tab.status !== 'complete') {
    await waitForTabComplete(tab.id, expectedUrl ?? tab.url);
    return chrome.tabs.get(tab.id);
  }

  return tab;
}

export async function waitForTabComplete(
  tabId: number,
  expectedUrl?: string,
): Promise<void> {
  const expectedOrigin = expectedUrl ? extractUrlOrigin(expectedUrl) : null;

  await new Promise<void>((resolve, reject) => {
    let isSettled = false;

    const cleanup = () => {
      clearTimeout(timeoutId);
      chrome.tabs.onUpdated.removeListener(handleUpdated);
      chrome.tabs.onRemoved.removeListener(handleRemoved);
    };

    const settleResolve = () => {
      if (isSettled) return;
      isSettled = true;
      cleanup();
      resolve();
    };

    const settleReject = (error: Error) => {
      if (isSettled) return;
      isSettled = true;
      cleanup();
      reject(error);
    };

    const timeoutId = setTimeout(() => {
      settleReject(new Error('Timed out waiting for the AI web tab to load.'));
    }, TAB_LOAD_TIMEOUT_MS);

    const handleUpdated = (
      updatedTabId: number,
      changeInfo: chrome.tabs.TabChangeInfo,
      updatedTab: chrome.tabs.Tab,
    ) => {
      if (
        updatedTabId === tabId &&
        changeInfo.status === 'complete' &&
        isTabReadyForOrigin(updatedTab, expectedOrigin)
      ) {
        settleResolve();
      }
    };

    const handleRemoved = (removedTabId: number) => {
      if (removedTabId === tabId) {
        settleReject(new Error('The AI web tab was closed while loading.'));
      }
    };

    chrome.tabs.onUpdated.addListener(handleUpdated);
    chrome.tabs.onRemoved.addListener(handleRemoved);

    chrome.tabs
      .get(tabId)
      .then((existingTab) => {
        if (isTabReadyForOrigin(existingTab, expectedOrigin)) {
          settleResolve();
        }
      })
      .catch(() => {
        settleReject(new Error('The AI web tab is no longer available.'));
      });
  });
}

export async function navigateTabAndWait(
  tabId: number,
  targetUrl: string,
): Promise<chrome.tabs.Tab> {
  await preventTabAutoDiscard(tabId);

  const currentTab = await chrome.tabs.get(tabId);
  if (
    !currentTab.discarded &&
    currentTab.url === targetUrl &&
    currentTab.status === 'complete'
  ) {
    return currentTab;
  }

  const expectedOrigin = extractUrlOrigin(targetUrl);

  await new Promise<void>((resolve, reject) => {
    let isSettled = false;
    let hasObservedNavigationStart = currentTab.status !== 'loading';

    const cleanup = () => {
      clearTimeout(timeoutId);
      chrome.tabs.onUpdated.removeListener(handleUpdated);
      chrome.tabs.onRemoved.removeListener(handleRemoved);
    };

    const settleResolve = () => {
      if (isSettled) return;
      isSettled = true;
      cleanup();
      resolve();
    };

    const settleReject = (error: Error) => {
      if (isSettled) return;
      isSettled = true;
      cleanup();
      reject(error);
    };

    const timeoutId = setTimeout(() => {
      settleReject(
        new Error('Timed out waiting for the AI web tab to navigate.'),
      );
    }, TAB_LOAD_TIMEOUT_MS);

    const handleUpdated = (
      updatedTabId: number,
      changeInfo: chrome.tabs.TabChangeInfo,
      updatedTab: chrome.tabs.Tab,
    ) => {
      if (updatedTabId !== tabId) return;

      if (changeInfo.status === 'loading' || changeInfo.url !== undefined) {
        hasObservedNavigationStart = true;
      }

      if (
        changeInfo.status === 'complete' &&
        hasObservedNavigationStart &&
        isTabReadyForOrigin(updatedTab, expectedOrigin)
      ) {
        settleResolve();
      }
    };

    const handleRemoved = (removedTabId: number) => {
      if (removedTabId === tabId) {
        settleReject(new Error('The AI web tab was closed during navigation.'));
      }
    };

    chrome.tabs.onUpdated.addListener(handleUpdated);
    chrome.tabs.onRemoved.addListener(handleRemoved);

    chrome.tabs.update(tabId, { url: targetUrl }).catch((error) => {
      settleReject(
        error instanceof Error
          ? error
          : new Error('Failed to navigate the AI web tab.'),
      );
    });
  });

  return chrome.tabs.get(tabId);
}

export async function findOrCreateProviderTab(
  provider: ProviderId,
  existingConversationUrl: string | null,
): Promise<chrome.tabs.Tab> {
  const providerConfig = PROVIDERS[provider];
  const openProviderTabs = await chrome.tabs.query({
    url: providerConfig.originPattern,
  });

  const firstOpenWithUrl = openProviderTabs.find((tab) => Boolean(tab.url));
  if (firstOpenWithUrl?.url) {
    await setLastProviderBaseUrl(
      provider,
      providerConfig.extractNewChatUrl(firstOpenWithUrl.url),
    );
  }

  if (existingConversationUrl) {
    const exactConversationTab = openProviderTabs.find(
      (tab) =>
        tab.id !== undefined &&
        isMatchingConversationUrl(provider, tab.url, existingConversationUrl),
    );
    if (exactConversationTab?.id !== undefined) {
      return ensureTabAwakeAndLoaded(
        exactConversationTab,
        existingConversationUrl,
      );
    }

    const reusableTab = openProviderTabs.find((tab) => tab.id !== undefined);
    if (reusableTab?.id !== undefined) {
      return navigateTabAndWait(reusableTab.id, existingConversationUrl);
    }

    const reopenedTab = await chrome.tabs.create({
      url: existingConversationUrl,
      active: false,
    });
    if (reopenedTab.id !== undefined) {
      await preventTabAutoDiscard(reopenedTab.id);
      await waitForTabComplete(reopenedTab.id, existingConversationUrl);
    }
    return reopenedTab;
  }

  const openNewChatTab = openProviderTabs.find(
    (tab) => tab.id !== undefined && isNewChatUrl(provider, tab.url),
  );
  if (openNewChatTab?.id !== undefined) {
    return ensureTabAwakeAndLoaded(openNewChatTab, openNewChatTab.url);
  }

  const reusableTab = openProviderTabs.find((tab) => tab.id !== undefined);
  if (reusableTab?.id !== undefined && reusableTab.url) {
    const newChatUrl = providerConfig.extractNewChatUrl(reusableTab.url);
    return navigateTabAndWait(reusableTab.id, newChatUrl);
  }

  const rememberedBaseUrl = await getLastProviderBaseUrl(provider);
  const targetNewTabUrl = rememberedBaseUrl ?? providerConfig.baseUrl;
  const createdTab = await chrome.tabs.create({
    url: targetNewTabUrl,
    active: false,
  });
  if (createdTab.id !== undefined) {
    await preventTabAutoDiscard(createdTab.id);
    await waitForTabComplete(createdTab.id, targetNewTabUrl);
  }
  return createdTab;
}
