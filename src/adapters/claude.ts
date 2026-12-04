import { createSelectorBasedAdapter } from './createSelectorAdapter';
import type { WebAIAdapter } from './types';

export const claudeAdapter: WebAIAdapter = createSelectorBasedAdapter(
  'claude',
  {
    composer: [
      'div.ProseMirror[contenteditable="true"]',
      'fieldset [contenteditable="true"]',
      'div[role="textbox"][contenteditable="true"]',
    ],
    fileInput: [
      'input[data-testid="file-upload"]',
      'fieldset input[type="file"]',
      'input[type="file"]',
    ],
    composerContainer: [
      'fieldset',
      '[data-testid="chat-input-grid-container"]',
      'form',
    ],
    dropTarget: [
      'fieldset',
      'div.ProseMirror[contenteditable="true"]',
      'main',
    ],
    attachmentIndicator: [
      '[data-testid="file-thumbnail"]',
      '[data-testid="attachment-preview"]',
      'fieldset button[aria-label*="Remove" i]',
    ],
    uploadSpinner: [
      'fieldset [role="progressbar"]',
      'fieldset .animate-spin',
      '[data-testid="file-thumbnail"] [role="progressbar"]',
      '[data-testid="file-thumbnail"] .animate-spin',
    ],
    sendButton: [
      'button[aria-label*="Send Message" i]',
      'button[aria-label*="Send" i]',
      'button[type="submit"]',
    ],
    userTurn: ['[data-testid="user-message"]'],
    assistantResponse: [
      '.font-claude-response',
      '.font-claude-message',
      '[data-testid="assistant-message"]',
    ],
    stopButton: [
      'button[aria-label*="Stop Response" i]',
      'button[aria-label*="Stop" i]',
      '[data-is-streaming="true"]',
    ],
  },
);
