const DEFAULT_WAIT_TIMEOUT_MS = 20_000;
export const DOM_POLL_INTERVAL_MS = 250;

export function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

function isElementVisible(element: Element): boolean {
  if (!(element instanceof HTMLElement)) {
    return true;
  }
  const style = window.getComputedStyle(element);
  if (
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    style.opacity === '0'
  ) {
    return false;
  }
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function queryFirstVisible<T extends Element = HTMLElement>(
  selectors: readonly string[],
  root: ParentNode = document,
): T | null {
  for (const selector of selectors) {
    const matches = Array.from(root.querySelectorAll<T>(selector));
    const visible = matches.find(isElementVisible);
    if (visible) {
      return visible;
    }
  }
  return null;
}

export function queryFirstSelector<T extends Element = HTMLElement>(
  selectors: readonly string[],
  root: ParentNode = document,
): T | null {
  for (const selector of selectors) {
    const match = root.querySelector<T>(selector);
    if (match) {
      return match;
    }
  }
  return null;
}

export function queryFirstMatchingElements<T extends Element = HTMLElement>(
  selectors: readonly string[],
  root: ParentNode = document,
): T[] {
  for (const selector of selectors) {
    const matches = Array.from(root.querySelectorAll<T>(selector));
    if (matches.length > 0) {
      return matches;
    }
  }
  return [];
}

export function collectDeepElements<T extends Element>(
  selectors: readonly string[],
  root: ParentNode = document,
  collected: T[] = [],
): T[] {
  for (const selector of selectors) {
    const matches = root.querySelectorAll<T>(selector);
    for (const match of matches) {
      if (!collected.includes(match)) {
        collected.push(match);
      }
    }
  }

  const elements = root.querySelectorAll('*');
  for (const element of elements) {
    if (element.shadowRoot) {
      collectDeepElements<T>(selectors, element.shadowRoot, collected);
    }
  }
  return collected;
}

export async function waitForAnyElement<T extends HTMLElement = HTMLElement>(
  selectors: readonly string[],
  timeoutMs: number = DEFAULT_WAIT_TIMEOUT_MS,
): Promise<T> {
  const existing =
    queryFirstVisible<T>(selectors) ?? queryFirstSelector<T>(selectors);
  if (existing) {
    return existing;
  }

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await delay(DOM_POLL_INTERVAL_MS);
    const match =
      queryFirstVisible<T>(selectors) ?? queryFirstSelector<T>(selectors);
    if (match) {
      return match;
    }
  }

  throw new Error(
    'Timed out waiting for the AI page UI. Make sure you are signed in to this AI service.',
  );
}
