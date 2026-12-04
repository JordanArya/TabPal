import DOMPurify from 'dompurify';
import type { ChatMessage } from '../../domain/types';

export const ALLOWED_MESSAGE_HTML_TAGS = [
  'p',
  'br',
  'hr',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'mark',
  'sub',
  'sup',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'a',
  'span',
  'div',
  'dl',
  'dt',
  'dd',
] as const;

export const ALLOWED_MESSAGE_HTML_ATTRIBUTES = [
  'href',
  'title',
  'colspan',
  'rowspan',
  'start',
] as const;

const FORBIDDEN_MESSAGE_HTML_TAGS = [
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'form',
  'input',
  'button',
  'svg',
  'img',
  'video',
  'audio',
  'canvas',
  'textarea',
  'select',
] as const;

const FORBIDDEN_MESSAGE_HTML_ATTRIBUTES = ['style', 'class', 'id'] as const;

const SAFE_LINK_PROTOCOLS = new Set(['http:', 'https:']);

interface ElementWithSetHtml extends HTMLElement {
  setHTML(
    input: string,
    options?: {
      sanitizer?: {
        elements?: readonly string[];
        attributes?: readonly string[];
      };
    },
  ): void;
}

function supportsNativeSetHtml(
  element: HTMLElement,
): element is ElementWithSetHtml {
  return 'setHTML' in Element.prototype && typeof (element as Partial<ElementWithSetHtml>).setHTML === 'function';
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsedUrl = new URL(rawUrl);
    return SAFE_LINK_PROTOCOLS.has(parsedUrl.protocol);
  } catch {
    return false;
  }
}

function hardenRenderedLinks(container: HTMLElement): void {
  const anchors = container.querySelectorAll('a');
  for (const anchor of anchors) {
    const href = anchor.getAttribute('href');
    if (!href || !isSafeHttpUrl(href)) {
      anchor.removeAttribute('href');
      continue;
    }
    anchor.setAttribute('target', '_blank');
    anchor.setAttribute('rel', 'noopener noreferrer');
  }
}

export function sanitizeMessageHtml(rawHtml: string): string {
  const sanitized = DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [...ALLOWED_MESSAGE_HTML_TAGS],
    ALLOWED_ATTR: [...ALLOWED_MESSAGE_HTML_ATTRIBUTES],
    FORBID_TAGS: [...FORBIDDEN_MESSAGE_HTML_TAGS],
    FORBID_ATTR: [...FORBIDDEN_MESSAGE_HTML_ATTRIBUTES],
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
  });

  return sanitized.trim();
}

export function sanitizeChatMessages(messages: ChatMessage[]): ChatMessage[] {
  return messages.map((message) => {
    if (message.contentFormat !== 'html') {
      return message;
    }
    return {
      ...message,
      content: sanitizeMessageHtml(message.content),
    };
  });
}

export function renderSanitizedHtml(
  container: HTMLElement,
  rawHtml: string,
): void {
  if (supportsNativeSetHtml(container)) {
    container.setHTML(rawHtml, {
      sanitizer: {
        elements: ALLOWED_MESSAGE_HTML_TAGS,
        attributes: ALLOWED_MESSAGE_HTML_ATTRIBUTES,
      },
    });
  } else {
    container.innerHTML = DOMPurify.sanitize(rawHtml, {
      ALLOWED_TAGS: [...ALLOWED_MESSAGE_HTML_TAGS, '#text'],
      ALLOWED_ATTR: [...ALLOWED_MESSAGE_HTML_ATTRIBUTES],
      ALLOW_ARIA_ATTR: false,
      ALLOW_DATA_ATTR: false,
      KEEP_CONTENT: false,
    });
  }

  hardenRenderedLinks(container);
}
