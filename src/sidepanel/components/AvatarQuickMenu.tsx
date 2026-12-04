import React, { useEffect, useRef, useState } from 'react';
import { PROVIDER_LIST, PROVIDERS } from '../../domain/providers';
import type { ProviderId } from '../../domain/types';
import type { ThemeMode } from '../hooks/useTheme';
import {
  Check,
  ChevronLeft,
  Moon,
  RefreshCw,
  Settings,
  Sparkles,
  Sun,
  Upload,
  User,
} from './Icons';

interface AvatarQuickMenuProps {
  selectedProvider: ProviderId;
  themeMode: ThemeMode;
  isBusy: boolean;
  onSelectProvider: (provider: ProviderId) => void;
  onToggleTheme: () => void;
  onCheckActiveTab: () => void;
  onSelectLocalFile: (file: File) => void;
}

export function AvatarQuickMenu({
  selectedProvider,
  themeMode,
  isBusy,
  onSelectProvider,
  onToggleTheme,
  onCheckActiveTab,
  onSelectLocalFile,
}: AvatarQuickMenuProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isModelPickerOpen, setIsModelPickerOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeProviderLabel = PROVIDERS[selectedProvider].label;

  const closeAllMenus = () => {
    setIsMenuOpen(false);
    setIsModelPickerOpen(false);
    setIsSettingsOpen(false);
  };

  useEffect(() => {
    if (!isMenuOpen) return;

    const handlePointerDownOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        closeAllMenus();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeAllMenus();
      }
    };

    document.addEventListener('mousedown', handlePointerDownOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDownOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const handleToggleMenu = () => {
    setIsMenuOpen((wasOpen) => {
      if (wasOpen) {
        setIsModelPickerOpen(false);
        setIsSettingsOpen(false);
      }
      return !wasOpen;
    });
  };

  const handleFileInputChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      onSelectLocalFile(file);
      closeAllMenus();
    }
  };

  return (
    <div ref={containerRef} className="relative flex items-center justify-center">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={handleFileInputChange}
      />

      {isMenuOpen && (
        <div
          role="menu"
          aria-label="Quick menu"
          className="absolute bottom-[calc(100%+10px)] right-0 z-30 flex flex-col items-end gap-2 transition-all duration-200 ease-out"
        >
          {/* Settings Pill + Left Submenu */}
          <div className="relative flex items-center">
            {isSettingsOpen && (
              <div
                role="menu"
                aria-label="PDF source settings"
                className="before:absolute before:top-0 before:bottom-0 before:-right-2.5 before:w-2.5 before:content-[''] absolute right-[calc(100%+8px)] top-0 z-40 w-[164px] rounded-[12px] border border-[var(--border-default)] bg-[var(--bg-card)] p-1.5 shadow-[var(--shadow-popover)]"
              >
                <p className="px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                  PDF Source
                </p>
                <button
                  type="button"
                  role="menuitem"
                  disabled={isBusy}
                  onClick={() => {
                    onCheckActiveTab();
                    closeAllMenus();
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[12px] text-[var(--text-body-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                  <span>Check active tab</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={isBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[12px] text-[var(--text-body-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5 shrink-0" />
                  <span>Pick local PDF</span>
                </button>
              </div>
            )}

            <button
              type="button"
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={isSettingsOpen}
              onMouseEnter={() => {
                setIsModelPickerOpen(false);
              }}
              onClick={() => {
                setIsModelPickerOpen(false);
                setIsSettingsOpen((wasOpen) => !wasOpen);
              }}
              className={`flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-medium text-[var(--text-primary)] shadow-[var(--shadow-bubble)] transition-all duration-200 ease-out ${
                isSettingsOpen
                  ? 'border-[1.5px] border-[var(--accent-highlight)] bg-[var(--bg-hover)]'
                  : 'border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--accent-highlight)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <Settings className="h-[15px] w-[15px] shrink-0 text-[var(--text-body-muted)]" />
              <span>Settings</span>
            </button>
          </div>

          {/* Theme Toggle Pill */}
          <button
            type="button"
            role="menuitem"
            onMouseEnter={() => {
              setIsModelPickerOpen(false);
              setIsSettingsOpen(false);
            }}
            onClick={onToggleTheme}
            className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[var(--border-default)] bg-[var(--bg-card)] px-3.5 py-2 text-[12px] font-medium text-[var(--text-primary)] shadow-[var(--shadow-bubble)] transition-all duration-200 ease-out hover:border-[var(--accent-highlight)] hover:bg-[var(--bg-hover)]"
          >
            {themeMode === 'dark' ? (
              <>
                <Sun className="h-[15px] w-[15px] shrink-0 text-[var(--text-body-muted)]" />
                <span>Light mode</span>
              </>
            ) : (
              <>
                <Moon className="h-[15px] w-[15px] shrink-0 text-[var(--text-body-muted)]" />
                <span>Dark mode</span>
              </>
            )}
          </button>

          {/* Model Pill + Left-Opening Cascading Picker */}
          <div
            className="relative flex items-center"
            onMouseEnter={() => {
              setIsSettingsOpen(false);
              setIsModelPickerOpen(true);
            }}
          >
            {isModelPickerOpen && (
              <div
                role="menu"
                aria-label="Select AI provider"
                className="before:absolute before:top-0 before:bottom-0 before:-right-2.5 before:w-2.5 before:content-[''] absolute bottom-0 right-[calc(100%+8px)] z-40 w-[136px] rounded-[12px] border border-[var(--border-default)] bg-[var(--bg-card)] p-1.5 shadow-[var(--shadow-popover)]"
              >
                <p className="px-2 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                  Model
                </p>
                <div className="flex flex-col gap-0.5">
                  {PROVIDER_LIST.map((provider) => {
                    const isSelected = provider.id === selectedProvider;
                    return (
                      <button
                        key={provider.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isSelected}
                        disabled={isBusy}
                        onClick={() => {
                          onSelectProvider(provider.id);
                          closeAllMenus();
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-[8px] px-2.5 py-1.5 text-left text-[12px] transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                          isSelected
                            ? 'bg-[var(--bg-hover)] font-medium text-[var(--text-primary)]'
                            : 'text-[var(--text-body-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span>{provider.label}</span>
                        {isSelected && (
                          <Check className="h-[13px] w-[13px] shrink-0 text-[var(--text-primary)]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={isModelPickerOpen}
              onClick={() => {
                setIsSettingsOpen(false);
                setIsModelPickerOpen((wasOpen) => !wasOpen);
              }}
              className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-medium text-[var(--text-primary)] shadow-[var(--shadow-bubble)] transition-all duration-200 ease-out ${
                isModelPickerOpen
                  ? 'border-[1.5px] border-[var(--accent-highlight)] bg-[var(--bg-hover)]'
                  : 'border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--accent-highlight)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <ChevronLeft className="h-[13px] w-[13px] shrink-0 text-[var(--text-muted)]" />
              <Sparkles className="h-[15px] w-[15px] shrink-0 text-[var(--icon-model)]" />
              <span>Model: {activeProviderLabel}</span>
            </button>
          </div>
        </div>
      )}

      {/* Circular Avatar Trigger */}
      <button
        type="button"
        onClick={handleToggleMenu}
        aria-expanded={isMenuOpen}
        aria-haspopup="menu"
        aria-label="Open quick menu"
        className={`flex h-[36px] w-[36px] cursor-pointer items-center justify-center rounded-full bg-[var(--avatar-bg)] text-[var(--avatar-icon)] shadow-[var(--shadow-bubble)] transition-all duration-200 ease-out ${
          isMenuOpen
            ? 'border-[1.5px] border-[var(--accent-highlight)]'
            : 'border border-[var(--avatar-border)] hover:border-[1.5px] hover:border-[var(--accent-highlight)]'
        }`}
      >
        <User className="h-[18px] w-[18px]" />
      </button>
    </div>
  );
}
