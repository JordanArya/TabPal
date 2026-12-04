import { sanitizeMessageHtml } from '../../infrastructure/html/htmlSanitizer';

const NON_CONTENT_CHROME_SELECTOR = [
  'script',
  'style',
  'noscript',
  'iframe',
  'svg',
  'img',
  'video',
  'audio',
  'canvas',
  'button',
  'input',
  'textarea',
  'select',
  'form',
  'mat-icon',
  '.cdk-visually-hidden',
  '.sr-only',
  '.visually-hidden',
  '[aria-hidden="true"]',
  '[role="button"]',
  '[role="toolbar"]',
].join(', ');

export function hasVisibleTextContent(html: string): boolean {
  const strippedText = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return strippedText.length > 0;
}

export function extractSanitizedElementHtml(element: HTMLElement): string {
  const clone = element.cloneNode(true) as HTMLElement;
  for (const chromeNode of clone.querySelectorAll(NON_CONTENT_CHROME_SELECTOR)) {
    chromeNode.remove();
  }

  const sanitizedHtml = sanitizeMessageHtml(clone.innerHTML);
  return hasVisibleTextContent(sanitizedHtml) ? sanitizedHtml : '';
}
