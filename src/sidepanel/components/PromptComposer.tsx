import React from 'react';
import { Loader2, Send } from './Icons';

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
  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      onSubmit();
    }
  };

  return (
    <footer className="border-t border-slate-800/80 bg-slate-900/70 p-2.5">
      <div className="flex items-end gap-2 rounded-xl border border-slate-700/80 bg-slate-950 px-2.5 py-2 focus-within:border-sky-500/70">
        <textarea
          rows={2}
          value={promptInput}
          onChange={(event) => onChangePrompt(event.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isDisabled}
          placeholder={placeholder}
          className="max-h-28 flex-1 resize-none bg-transparent text-xs text-slate-100 placeholder-slate-500 focus:outline-none disabled:opacity-50"
        />
        <button
          type="button"
          onClick={onSubmit}
          disabled={isDisabled || !promptInput.trim()}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white transition hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500"
        >
          {isSending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </button>
      </div>
    </footer>
  );
}
