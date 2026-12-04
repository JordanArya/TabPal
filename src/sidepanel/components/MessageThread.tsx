import { useEffect, useRef } from 'react';
import type { ChatMessage } from '../../domain/types';
import { Loader2, Sparkles } from './Icons';
import { SafeMarkdown } from './SafeMarkdown';
import { SanitizedHtmlContent } from './SanitizedHtmlContent';

const QUICK_PROMPTS = [
  'Summarize this PDF in clear bullet points.',
  'What are the key takeaways and conclusions?',
  'Explain the main concepts in simple terms.',
] as const;

interface MessageThreadProps {
  messages: readonly ChatMessage[];
  streamingReply: string;
  statusText: string | null;
  requestError: string | null;
  hasLoadedPdf: boolean;
  isSending: boolean;
  activeProviderLabel: string;
  onSelectQuickPrompt: (prompt: string) => void;
}

export function MessageThread({
  messages,
  streamingReply,
  statusText,
  requestError,
  hasLoadedPdf,
  isSending,
  activeProviderLabel,
  onSelectQuickPrompt,
}: MessageThreadProps) {
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, streamingReply]);

  return (
    <main className="flex-1 overflow-y-auto px-[12px] py-[12px]">
      {messages.length === 0 && !streamingReply ? (
        <div className="flex h-full flex-col items-center justify-center text-center">
          <div className="pb-1">
            <Sparkles className="h-[28px] w-[28px] text-[var(--icon-brand)] opacity-80" />
          </div>
          <div className="flex flex-col items-center gap-[6px]">
            <h2 className="text-[14px] font-medium leading-[20px] text-[var(--text-secondary)]">
              Ask {activeProviderLabel} about your PDF
            </h2>
            <p className="max-w-[240px] text-[12px] leading-[16px] text-[var(--text-muted)]">
              The full PDF is uploaded once per conversation and reused
              automatically for follow-ups.
            </p>
          </div>

          {hasLoadedPdf && (
            <div className="mt-6 flex w-full flex-col gap-2">
              {QUICK_PROMPTS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={isSending}
                  onClick={() => onSelectQuickPrompt(suggestion)}
                  className="w-full cursor-pointer rounded-[8px] border border-[var(--border-subtle)] bg-[var(--chip-bg)] px-[12px] py-[8px] text-left text-[12px] leading-[16px] text-[var(--text-body-muted)] transition-colors hover:border-[var(--border-default)] hover:bg-[var(--chip-hover-bg)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-[12px]">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex flex-col ${
                message.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`min-w-0 max-w-[92%] break-words rounded-[12px] px-[12px] py-[8px] text-[12px] leading-[19.5px] ${
                  message.role === 'user'
                    ? 'bg-[var(--bg-accent)] text-[var(--text-on-accent)]'
                    : 'overflow-x-hidden border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)]'
                }`}
              >
                {message.role === 'assistant' ? (
                  message.contentFormat === 'html' ? (
                    <SanitizedHtmlContent html={message.content} />
                  ) : (
                    <SafeMarkdown content={message.content} />
                  )
                ) : (
                  <p className="whitespace-pre-wrap">{message.content}</p>
                )}
              </div>
            </div>
          ))}

          {streamingReply && (
            <div className="flex flex-col items-start">
              <div className="min-w-0 max-w-[92%] overflow-x-hidden break-words rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-card)] px-[12px] py-[8px] text-[12px] leading-[19.5px] text-[var(--text-primary)]">
                <SanitizedHtmlContent html={streamingReply} />
              </div>
            </div>
          )}

          {statusText && (
            <div className="flex items-center gap-2 text-[12px] text-[var(--text-muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-highlight)]" />
              <span>{statusText}</span>
            </div>
          )}

          {requestError && (
            <div className="rounded-[8px] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-[12px] py-[8px] text-[12px] text-[var(--danger-text)]">
              {requestError}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      )}
    </main>
  );
}
