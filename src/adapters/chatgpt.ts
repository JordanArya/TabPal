import { createSelectorBasedAdapter } from './createSelectorAdapter';
import type { WebAIAdapter } from './types';

export const chatgptAdapter: WebAIAdapter = createSelectorBasedAdapter(
  'chatgpt',
  {
    composer: [
      '#prompt-textarea',
      'div.ProseMirror[contenteditable="true"]',
      'textarea[name="prompt-textarea"]',
    ],
    fileInput: ['form input[type="file"]', 'input[type="file"]'],
    composerContainer: ['form', '[data-testid="composer-background"]'],
    dropTarget: ['form', '#prompt-textarea', 'main'],
    attachmentIndicator: [
      'button[aria-label*="Remove file" i]',
      '[data-testid="file-attachment"]',
    ],
    uploadSpinner: [
      'form [role="progressbar"]',
      'form [data-testid="file-upload-spinner"]',
      'form .animate-spin',
    ],
    sendButton: [
      'button[data-testid="send-button"]',
      'button[aria-label*="Send prompt" i]',
      'button[aria-label*="Send" i]',
    ],
    userTurn: ['[data-message-author-role="user"]'],
    userText: ['.whitespace-pre-wrap'],
    assistantResponse: [
      '[data-message-author-role="assistant"] .markdown',
      '[data-message-author-role="assistant"]',
    ],
    stopButton: [
      'button[data-testid="stop-button"]',
      'button[aria-label*="Stop" i]',
    ],
  },
);
