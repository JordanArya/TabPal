import { delay, DOM_POLL_INTERVAL_MS, queryFirstVisible } from './domQuery';

const SEND_BUTTON_WAIT_TIMEOUT_MS = 30_000;
const ENTER_FALLBACK_VERIFY_DELAY_MS = 500;

function readEditorText(editor: HTMLElement): string {
  if (
    editor instanceof HTMLTextAreaElement ||
    editor instanceof HTMLInputElement
  ) {
    return editor.value.trim();
  }
  return (editor.textContent ?? '').trim();
}

export async function populateComposerInput(
  editor: HTMLElement,
  promptText: string,
): Promise<void> {
  editor.focus();

  if (
    editor instanceof HTMLTextAreaElement ||
    editor instanceof HTMLInputElement
  ) {
    const prototype =
      editor instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    const nativeValueSetter = Object.getOwnPropertyDescriptor(
      prototype,
      'value',
    )?.set;
    if (nativeValueSetter) {
      nativeValueSetter.call(editor, promptText);
    } else {
      editor.value = promptText;
    }
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    editor.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }

  const selection = window.getSelection();
  if (selection) {
    const range = document.createRange();
    range.selectNodeContents(editor);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  const inserted = document.execCommand('insertText', false, promptText);
  if (inserted && (editor.textContent ?? '').includes(promptText)) {
    return;
  }

  // Background tabs often reject execCommand; ProseMirror and Quill accept synthetic paste events.
  const textTransfer = new DataTransfer();
  textTransfer.setData('text/plain', promptText);
  editor.dispatchEvent(
    new ClipboardEvent('paste', {
      bubbles: true,
      cancelable: true,
      composed: true,
      clipboardData: textTransfer,
    }),
  );

  if ((editor.textContent ?? '').includes(promptText)) {
    return;
  }

  const isRichParagraphEditor =
    editor.classList.contains('ProseMirror') ||
    editor.classList.contains('ql-editor');
  if (isRichParagraphEditor) {
    const paragraph = document.createElement('p');
    paragraph.textContent = promptText;
    editor.replaceChildren(paragraph);
    editor.classList.remove('ql-blank');
  } else {
    editor.textContent = promptText;
  }

  editor.dispatchEvent(
    new InputEvent('input', {
      bubbles: true,
      inputType: 'insertText',
      data: promptText,
    }),
  );
}

export async function waitAndClickSendButton(
  submitSelectors: readonly string[],
  editor: HTMLElement,
  timeoutMs: number = SEND_BUTTON_WAIT_TIMEOUT_MS,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const submitButton = queryFirstVisible<HTMLButtonElement>(submitSelectors);
    const isEnabled =
      submitButton &&
      !submitButton.disabled &&
      submitButton.getAttribute('aria-disabled') !== 'true';

    if (isEnabled) {
      submitButton.click();
      return;
    }
    await delay(DOM_POLL_INTERVAL_MS);
  }

  const textBeforeEnter = readEditorText(editor);

  editor.focus();
  editor.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      bubbles: true,
      cancelable: true,
    }),
  );

  await delay(ENTER_FALLBACK_VERIFY_DELAY_MS);
  const textAfterEnter = readEditorText(editor);
  const submitButton = queryFirstVisible<HTMLButtonElement>(submitSelectors);
  const isStillBlocked =
    textBeforeEnter.length > 0 &&
    textAfterEnter === textBeforeEnter &&
    submitButton !== null &&
    (submitButton.disabled ||
      submitButton.getAttribute('aria-disabled') === 'true');

  if (isStillBlocked) {
    throw new Error(
      'Timed out waiting for the AI page to finish uploading the PDF and enable the Send button.',
    );
  }
}
