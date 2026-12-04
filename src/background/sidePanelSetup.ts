async function enableSidePanelOnActionClick(): Promise<void> {
  if (!chrome.sidePanel?.setPanelBehavior) {
    return;
  }

  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('No SW')) {
      return;
    }
    console.error('Failed to configure sidePanel behavior:', error);
  }
}

export function registerSidePanelBehavior(): void {
  chrome.runtime.onInstalled.addListener(() => {
    void enableSidePanelOnActionClick();
  });

  chrome.runtime.onStartup.addListener(() => {
    void enableSidePanelOnActionClick();
  });
}
