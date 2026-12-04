import {
  collectDeepElements,
  delay,
  DOM_POLL_INTERVAL_MS,
  queryFirstSelector,
  queryFirstVisible,
} from './domQuery';

const ATTACHMENT_APPEAR_TIMEOUT_MS = 3_500;
const SPINNER_APPEAR_GRACE_MS = 2_000;
const UPLOAD_SETTLE_DELAY_MS = 2_500;
const UPLOAD_POST_SPINNER_SETTLE_MS = 600;
const UPLOAD_MAX_WAIT_MS = 45_000;
const MIN_SHORT_FILENAME_LENGTH = 4;

export interface AttachFileOptions {
  file: File;
  fileInputSelectors: readonly string[];
  composerSelectors: readonly string[];
  dropTargetSelectors: readonly string[];
  composerContainerSelectors?: readonly string[];
  attachmentIndicatorSelectors?: readonly string[];
  uploadSpinnerSelectors?: readonly string[];
}

interface AttachmentBaseline {
  indicatorCount: number;
  containerHadFileName: boolean;
}

function findBestPdfFileInput(
  selectors: readonly string[],
): HTMLInputElement | null {
  const candidates = collectDeepElements<HTMLInputElement>(selectors);
  if (candidates.length === 0) {
    return null;
  }

  const explicitPdfInput = candidates.find((input) => {
    const accept = (input.getAttribute('accept') ?? '').toLowerCase();
    return accept.includes('pdf');
  });
  if (explicitPdfInput) {
    return explicitPdfInput;
  }

  const generalFileInput = candidates.find((input) => {
    const accept = (input.getAttribute('accept') ?? '').toLowerCase().trim();
    return accept === '' || accept === '*/*' || !accept.startsWith('image/');
  });
  return generalFileInput ?? candidates[0];
}

function getComposerScopeRoot(
  composerContainerSelectors: readonly string[],
): ParentNode | null {
  if (composerContainerSelectors.length === 0) {
    return null;
  }
  return (
    queryFirstVisible<HTMLElement>(composerContainerSelectors) ??
    queryFirstSelector<HTMLElement>(composerContainerSelectors)
  );
}

function countMatchingElements(
  selectors: readonly string[],
  root: ParentNode,
): number {
  const uniqueMatches = new Set<Element>();
  for (const selector of selectors) {
    for (const element of root.querySelectorAll(selector)) {
      uniqueMatches.add(element);
    }
  }
  return uniqueMatches.size;
}

function captureAttachmentBaseline(
  fileName: string,
  attachmentIndicatorSelectors: readonly string[],
  composerContainerSelectors: readonly string[],
): AttachmentBaseline {
  const scopeRoot = getComposerScopeRoot(composerContainerSelectors) ?? document;
  const indicatorCount = countMatchingElements(
    attachmentIndicatorSelectors,
    scopeRoot,
  );
  const scopeText =
    scopeRoot instanceof HTMLElement ? (scopeRoot.innerText ?? '') : '';
  const shortName = fileName.replace(/\.pdf$/i, '');
  const containerHadFileName =
    scopeText.includes(fileName) ||
    (shortName.length >= MIN_SHORT_FILENAME_LENGTH &&
      scopeText.includes(shortName));

  return { indicatorCount, containerHadFileName };
}

function hasNewAttachmentAppeared(
  fileName: string,
  attachmentIndicatorSelectors: readonly string[],
  composerContainerSelectors: readonly string[],
  baseline: AttachmentBaseline,
): boolean {
  const scopeRoot = getComposerScopeRoot(composerContainerSelectors);

  if (attachmentIndicatorSelectors.length > 0) {
    const indicatorRoot = scopeRoot ?? document;
    const currentIndicatorCount = countMatchingElements(
      attachmentIndicatorSelectors,
      indicatorRoot,
    );
    if (currentIndicatorCount > baseline.indicatorCount) {
      return true;
    }
  }

  if (scopeRoot instanceof HTMLElement && !baseline.containerHadFileName) {
    const scopeText = scopeRoot.innerText ?? '';
    const shortName = fileName.replace(/\.pdf$/i, '');
    if (
      scopeText.includes(fileName) ||
      (shortName.length >= MIN_SHORT_FILENAME_LENGTH &&
        scopeText.includes(shortName))
    ) {
      return true;
    }
  }

  return false;
}

async function waitForAttachmentToAppear(
  fileName: string,
  attachmentIndicatorSelectors: readonly string[],
  composerContainerSelectors: readonly string[],
  baseline: AttachmentBaseline,
): Promise<boolean> {
  const deadline = Date.now() + ATTACHMENT_APPEAR_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (
      hasNewAttachmentAppeared(
        fileName,
        attachmentIndicatorSelectors,
        composerContainerSelectors,
        baseline,
      )
    ) {
      return true;
    }
    await delay(DOM_POLL_INTERVAL_MS);
  }
  return hasNewAttachmentAppeared(
    fileName,
    attachmentIndicatorSelectors,
    composerContainerSelectors,
    baseline,
  );
}

async function waitForUploadToFinish(
  uploadSpinnerSelectors: readonly string[],
): Promise<void> {
  if (uploadSpinnerSelectors.length === 0) {
    await delay(UPLOAD_SETTLE_DELAY_MS);
    return;
  }

  const spinnerAppearDeadline = Date.now() + SPINNER_APPEAR_GRACE_MS;
  let spinnerSeen = false;
  while (Date.now() < spinnerAppearDeadline) {
    if (queryFirstVisible(uploadSpinnerSelectors)) {
      spinnerSeen = true;
      break;
    }
    await delay(DOM_POLL_INTERVAL_MS);
  }

  if (!spinnerSeen) {
    await delay(UPLOAD_POST_SPINNER_SETTLE_MS);
    return;
  }

  const uploadDeadline = Date.now() + UPLOAD_MAX_WAIT_MS;
  while (Date.now() < uploadDeadline) {
    const spinner = queryFirstVisible(uploadSpinnerSelectors);
    if (!spinner) {
      await delay(UPLOAD_POST_SPINNER_SETTLE_MS);
      return;
    }
    await delay(DOM_POLL_INTERVAL_MS);
  }
}

function createFileDataTransfer(file: File): DataTransfer {
  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(file);
  return dataTransfer;
}

export async function attachFileToPage({
  file,
  fileInputSelectors,
  composerSelectors,
  dropTargetSelectors,
  composerContainerSelectors = [],
  attachmentIndicatorSelectors = [],
  uploadSpinnerSelectors = [],
}: AttachFileOptions): Promise<void> {
  const baseline = captureAttachmentBaseline(
    file.name,
    attachmentIndicatorSelectors,
    composerContainerSelectors,
  );

  // Strategy 1: Direct <input type="file"> (including inside open Shadow DOMs)
  const fileInput = findBestPdfFileInput(fileInputSelectors);
  if (fileInput) {
    try {
      fileInput.value = '';
    } catch {
      // Some browsers restrict resetting value on detached inputs.
    }
    const dataTransfer = createFileDataTransfer(file);
    fileInput.files = dataTransfer.files;
    fileInput.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    fileInput.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    const attachedViaInput = await waitForAttachmentToAppear(
      file.name,
      attachmentIndicatorSelectors,
      composerContainerSelectors,
      baseline,
    );
    if (attachedViaInput) {
      await waitForUploadToFinish(uploadSpinnerSelectors);
      return;
    }
  }

  // Strategy 2: Synthetic Clipboard paste directly onto the focused editable composer
  const composer =
    queryFirstVisible<HTMLElement>(composerSelectors) ??
    queryFirstSelector<HTMLElement>(composerSelectors);
  if (composer) {
    composer.focus();
    const pasteTransfer = createFileDataTransfer(file);
    const pasteEvent = new ClipboardEvent('paste', {
      bubbles: true,
      cancelable: true,
      composed: true,
      clipboardData: pasteTransfer,
    });
    composer.dispatchEvent(pasteEvent);
    const attachedViaPaste = await waitForAttachmentToAppear(
      file.name,
      attachmentIndicatorSelectors,
      composerContainerSelectors,
      baseline,
    );
    if (attachedViaPaste) {
      await waitForUploadToFinish(uploadSpinnerSelectors);
      return;
    }
  }

  // Strategy 3: Full dragenter -> dragover -> drop sequence on drop targets
  const dropTargets = [
    composer,
    queryFirstVisible<HTMLElement>(dropTargetSelectors),
    queryFirstSelector<HTMLElement>(dropTargetSelectors),
    document.body,
  ].filter((target, index, list): target is HTMLElement => {
    return target !== null && list.indexOf(target) === index;
  });

  for (const dropTarget of dropTargets) {
    const dropTransfer = createFileDataTransfer(file);
    for (const eventType of ['dragenter', 'dragover', 'drop'] as const) {
      dropTarget.dispatchEvent(
        new DragEvent(eventType, {
          bubbles: true,
          cancelable: true,
          composed: true,
          dataTransfer: dropTransfer,
        }),
      );
    }

    const attachedViaDrop = await waitForAttachmentToAppear(
      file.name,
      attachmentIndicatorSelectors,
      composerContainerSelectors,
      baseline,
    );
    if (attachedViaDrop) {
      await waitForUploadToFinish(uploadSpinnerSelectors);
      return;
    }
  }

  throw new Error(
    `Could not attach "${file.name}" automatically. Try opening the AI tab once or dragging the PDF there directly.`,
  );
}
