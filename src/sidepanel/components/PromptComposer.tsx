import React, { useLayoutEffect, useRef } from 'react';
import { Loader2, Send } from './Icons';

const MAX_COMPOSER_HEIGHT_PX = 160;

interface PromptComposerProps {
  promptInput: string;
  placeholder: string;
  isDisabled: boolean;
  isSending: boolean;
  onChangePrompt: (value: string) => void;
  onSubmit: () => void;
}

export function PromptComposer({
  promptInput,
  placeholder,
  isDisabled,
  isSending,
  onChangePrompt,
  onSubmit,
}: PromptComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = 'auto';
    const nextHeight = Math.min(textarea.scrollHeight, MAX_COMPOSER_HEIGHT_PX);
    textarea.style.height = `${nextHeight}px`;
    textarea.style.overflowY =
      textarea.scrollHeight > MAX_COMPOSER_HEIGHT_PX ? 'auto' : 'hidden';
  }, [promptInput]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      onSubmit();
    }
  };

  return (
    <footer className="bg-transparent p-[10px]">
      <div className="flex flex-col gap-[6px] rounded-[12px] border border-[var(--border-default)] bg-[var(--bg-card)] px-[10px] py-[8px] transition-colors focus-within:border-[var(--accent-highlight)]">
        <textarea
          ref={textareaRef}
          rows={1}
          value={promptInput}
          onChange={(event) => onChangePrompt(event.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isDisabled}
          placeholder={placeholder}
          className="composer-scrollbar min-h-[24px] max-h-[160px] w-full resize-none overflow-y-hidden bg-transparent text-[12px] leading-[18px] text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none disabled:opacity-60"
        />
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onSubmit}
            disabled={isDisabled || !promptInput.trim()}
            aria-label="Send message"
            className="flex h-[32px] w-[32px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] bg-[var(--bg-accent)] text-[var(--text-on-accent)] transition-colors hover:bg-[var(--bg-accent-hover)] disabled:cursor-not-allowed disabled:bg-[var(--bg-elevated)] disabled:text-[var(--text-muted)]"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
