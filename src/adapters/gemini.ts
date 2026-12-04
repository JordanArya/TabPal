import { createSelectorBasedAdapter } from './createSelectorAdapter';
import type { WebAIAdapter } from './types';

export const geminiAdapter: WebAIAdapter = createSelectorBasedAdapter(
  'gemini',
  {
    composer: [
      'rich-textarea .ql-editor[contenteditable="true"]',
      '.ql-editor[contenteditable="true"]',
      'div[role="textbox"][contenteditable="true"]',
    ],
    fileInput: ['input[type="file"][accept*="pdf" i]', 'input[type="file"]'],
    composerContainer: [
      'input-area-v2',
      '.input-area-container',
      'fieldset',
      'form',
    ],
    dropTarget: [
      'input-area-v2',
      '.input-area-container',
      'rich-textarea',
      'main',
    ],
    attachmentIndicator: [
      'uploader-file-preview',
      '.file-preview-container',
      'button[aria-label*="Remove file" i]',
      '[data-test-id*="file-preview" i]',
    ],
    uploadSpinner: [
      'uploader-file-preview mat-progress-spinner',
      'uploader-file-preview [role="progressbar"]',
      '.file-preview-container mat-progress-spinner',
    ],
    sendButton: [
      'button.send-button',
      'button[aria-label*="Send" i]',
      'button[mattooltip*="Send" i]',
    ],
    userTurn: ['user-query', '.user-query-container'],
    userText: [
      '.query-text-line',
      '.query-text',
      '.user-query-bubble-with-background .query-text',
    ],
    assistantResponse: [
      'model-response message-content',
      '.model-response-text',
      'message-content .markdown',
    ],
    stopButton: ['button[aria-label*="Stop" i]', 'button.stop-button'],
  },
);
