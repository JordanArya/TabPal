import { BRIDGE_PORT_NAME } from '../domain/messaging';
import type { ProviderId } from '../domain/types';

const BRIDGE_CONNECT_MAX_ATTEMPTS = 12;
const BRIDGE_CONNECT_RETRY_DELAY_MS = 500;
const BRIDGE_HANDSHAKE_CONFIRM_MS = 150;

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

async function tryOpenBridgePort(
  tabId: number,
): Promise<chrome.runtime.Port | null> {
  try {
    const port = chrome.tabs.connect(tabId, { name: BRIDGE_PORT_NAME });
    const isConnected = await new Promise<boolean>((resolve) => {
      let isSettled = false;

      const handleDisconnect = () => {
        // Consume lastError so Chromium does not log an unchecked runtime error during retries.
        void chrome.runtime.lastError;
        if (!isSettled) {
          isSettled = true;
          resolve(false);
        }
      };

      port.onDisconnect.addListener(handleDisconnect);
      setTimeout(() => {
        if (!isSettled) {
          isSettled = true;
          port.onDisconnect.removeListener(handleDisconnect);
          resolve(true);
        }
      }, BRIDGE_HANDSHAKE_CONFIRM_MS);
    });

    return isConnected ? port : null;
  } catch {
    return null;
  }
}

export async function connectToTabBridge(
  tabId: number,
  provider: ProviderId,
): Promise<chrome.runtime.Port> {
  let hasAttemptedScriptInjection = false;

  for (
    let attempt = 0;
    attempt < BRIDGE_CONNECT_MAX_ATTEMPTS;
    attempt += 1
  ) {
    const connectedPort = await tryOpenBridgePort(tabId);
    if (connectedPort) {
      return connectedPort;
    }

    if (!hasAttemptedScriptInjection) {
      hasAttemptedScriptInjection = true;
      try {
        await chrome.scripting.executeScript({
          target: { tabId },
          files: [`content-scripts/${provider}.js`],
        });
      } catch {
        // Tab may still be loading; the retry loop will reconnect.
      }
    }

    await delay(BRIDGE_CONNECT_RETRY_DELAY_MS);
  }

  throw new Error(
    'Could not connect to the AI web tab. Please ensure the page loaded and reload the extension if needed.',
  );
}
