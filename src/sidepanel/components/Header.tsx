import { PROVIDER_LIST, PROVIDERS } from '../../domain/providers';
import type { ProviderId } from '../../domain/types';
import { ExternalLink, RefreshCw, RotateCcw, Sparkles } from './Icons';

interface HeaderProps {
  selectedProvider: ProviderId;
  hasConversationUrl: boolean;
  canResetConversation: boolean;
  isBusy: boolean;
  isSyncing: boolean;
  onSelectProvider: (provider: ProviderId) => void;
  onSyncConversation: () => void;
  onOpenConversationTab: () => void;
  onResetConversation: () => void;
}

export function Header({
  selectedProvider,
  hasConversationUrl,
  canResetConversation,
  isBusy,
  isSyncing,
  onSelectProvider,
  onSyncConversation,
  onOpenConversationTab,
  onResetConversation,
}: HeaderProps) {
  const activeProviderConfig = PROVIDERS[selectedProvider];

  return (
    <header className="px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-sky-400" />
          <span className="text-sm font-semibold tracking-tight">TabPal</span>
        </div>

        <div className="flex items-center gap-1">
          {hasConversationUrl && (
            <>
              <button
                type="button"
                onClick={onSyncConversation}
                disabled={isBusy}
                title={`Sync conversation with ${activeProviderConfig.label}`}
                className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 disabled:opacity-40"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                />
              </button>
              <button
                type="button"
                onClick={onOpenConversationTab}
                title={`Open in ${activeProviderConfig.label}`}
                className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onResetConversation}
            disabled={!canResetConversation || isBusy}
            title="Start new chat (re-uploads PDF on next message)"
            className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg p-1">
        {PROVIDER_LIST.map((provider) => {
          const isSelected = provider.id === selectedProvider;
          return (
            <button
              key={provider.id}
              type="button"
              disabled={isBusy}
              onClick={() => onSelectProvider(provider.id)}
              className={`rounded-md px-2 py-1 text-xs font-medium transition ${
                isSelected
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              } disabled:opacity-50`}
            >
              {provider.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
