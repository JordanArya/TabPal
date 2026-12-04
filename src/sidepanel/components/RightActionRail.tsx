import React from 'react';
import type { ProviderId } from '../../domain/types';
import type { ThemeMode } from '../hooks/useTheme';
import { AvatarQuickMenu } from './AvatarQuickMenu';
import { ExternalLink, RefreshCw, SquarePen } from './Icons';

interface RailBubbleButtonProps {
  tooltip: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}

function RailBubbleButton({
  tooltip,
  onClick,
  disabled = false,
  children,
}: RailBubbleButtonProps) {
  return (
    <div className="group relative flex items-center justify-center">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={tooltip}
        className="flex h-[36px] w-[36px] cursor-pointer items-center justify-center rounded-full border border-[var(--border-rail)] bg-[var(--bg-card)] text-[var(--text-body-muted)] shadow-[var(--shadow-bubble)] transition-all duration-150 ease-out hover:border-[1.5px] hover:border-[var(--accent-highlight)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:border-[1.5px] focus-visible:border-[var(--accent-highlight)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-[var(--disabled-rail-opacity)] disabled:hover:border disabled:hover:border-[var(--border-rail)] disabled:hover:bg-[var(--bg-card)] disabled:hover:text-[var(--text-body-muted)]"
      >
        {children}
      </button>

      <span
        role="tooltip"
        className="pointer-events-none invisible absolute right-[calc(100%+10px)] top-1/2 z-30 -translate-y-1/2 translate-x-1 whitespace-nowrap rounded-full border border-[var(--tooltip-border)] bg-[var(--tooltip-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--tooltip-text)] opacity-0 shadow-[var(--shadow-bubble)] transition-all duration-150 ease-out group-hover:visible group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-x-0 group-focus-within:opacity-100"
      >
        {tooltip}
      </span>
    </div>
  );
}

interface RightActionRailProps {
  selectedProvider: ProviderId;
  themeMode: ThemeMode;
  hasConversationUrl: boolean;
  canResetConversation: boolean;
  isBusy: boolean;
  isSyncing: boolean;
  onSelectProvider: (provider: ProviderId) => void;
  onToggleTheme: () => void;
  onSyncConversation: () => void;
  onOpenConversationTab: () => void;
  onResetConversation: () => void;
  onCheckActiveTab: () => void;
  onSelectLocalFile: (file: File) => void;
}

export function RightActionRail({
  selectedProvider,
  themeMode,
  hasConversationUrl,
  canResetConversation,
  isBusy,
  isSyncing,
  onSelectProvider,
  onToggleTheme,
  onSyncConversation,
  onOpenConversationTab,
  onResetConversation,
  onCheckActiveTab,
  onSelectLocalFile,
}: RightActionRailProps) {
  return (
    <aside
      aria-label="Conversation actions"
      className="relative z-20 flex h-full w-[52px] shrink-0 flex-col items-center justify-between overflow-visible px-[4px] py-[10px]"
    >
      <div className="flex flex-col items-center gap-[10px]">
        {hasConversationUrl && (
          <>
            <RailBubbleButton
              tooltip="Sync conversation"
              onClick={onSyncConversation}
              disabled={isBusy}
            >
              <RefreshCw
                className={`h-[18px] w-[18px] ${isSyncing ? 'animate-spin' : ''}`}
              />
            </RailBubbleButton>

            <RailBubbleButton
              tooltip="Open in provider tab"
              onClick={onOpenConversationTab}
            >
              <ExternalLink className="h-[18px] w-[18px]" />
            </RailBubbleButton>

            <div
              aria-hidden="true"
              className="h-px w-[24px] bg-[var(--border-default)]"
            />
          </>
        )}

        <RailBubbleButton
          tooltip="New chat (resets thread)"
          onClick={onResetConversation}
          disabled={!canResetConversation || isBusy}
        >
          <SquarePen className="h-[18px] w-[18px]" />
        </RailBubbleButton>
      </div>

      <AvatarQuickMenu
        selectedProvider={selectedProvider}
        themeMode={themeMode}
        isBusy={isBusy}
        onSelectProvider={onSelectProvider}
        onToggleTheme={onToggleTheme}
        onCheckActiveTab={onCheckActiveTab}
        onSelectLocalFile={onSelectLocalFile}
      />
    </aside>
  );
}
