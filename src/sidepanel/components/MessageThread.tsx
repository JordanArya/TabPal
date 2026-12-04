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
    <main className="flex-1 overflow-y-auto px-3 py-3">
      {messages.length === 0 && !streamingReply ? (
        <div className="flex h-full flex-col items-center justify-center text-center">
          <Sparkles className="mb-2 h-7 w-7 text-sky-400/80" />
          <h2 className="text-sm font-medium text-slate-200">
            Ask {activeProviderLabel} about your PDF
          </h2>
          <p className="mt-1 max-w-[260px] text-xs text-slate-400">
            The full PDF is uploaded once per conversation and reused
            automatically for follow-ups.
          </p>

          {hasLoadedPdf && (
            <div className="mt-4 flex w-full flex-col gap-1.5">
              {QUICK_PROMPTS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={isSending}
                  onClick={() => onSelectQuickPrompt(suggestion)}
                  className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-left text-xs text-slate-300 transition hover:border-slate-700 hover:bg-slate-800/80"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex flex-col ${
                message.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`min-w-0 max-w-[92%] break-words rounded-xl px-3 py-2 text-xs leading-relaxed ${
                  message.role === 'user'
                    ? 'bg-sky-600 text-white'
                    : 'overflow-x-hidden border border-slate-800 bg-slate-900/90 text-slate-100'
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
              <div className="min-w-0 max-w-[92%] overflow-x-hidden break-words rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs leading-relaxed text-slate-100">
                <SanitizedHtmlContent html={streamingReply} />
              </div>
            </div>
          )}

          {statusText && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
              <span>{statusText}</span>
            </div>
          )}

          {requestError && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {requestError}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      )}
    </main>
  );
}
