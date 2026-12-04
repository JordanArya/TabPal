import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'tabpal:theme';
const DEFAULT_THEME_MODE: ThemeMode = 'dark';

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'dark' || value === 'light';
}

function applyThemeToDocument(themeMode: ThemeMode): void {
  document.documentElement.dataset.theme = themeMode;
}

export function useTheme() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(DEFAULT_THEME_MODE);

  useEffect(() => {
    applyThemeToDocument(themeMode);
  }, [themeMode]);

  useEffect(() => {
    let isCancelled = false;

    const loadSavedTheme = async () => {
      if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
      try {
        const stored = await chrome.storage.local.get(THEME_STORAGE_KEY);
        const savedTheme = stored[THEME_STORAGE_KEY];
        if (!isCancelled && isThemeMode(savedTheme)) {
          setThemeMode(savedTheme);
          applyThemeToDocument(savedTheme);
        }
      } catch {
        // Ignore storage read failures and fall back to default theme.
      }
    };

    void loadSavedTheme();

    return () => {
      isCancelled = true;
    };
  }, []);

  const persistTheme = useCallback((nextTheme: ThemeMode) => {
    setThemeMode(nextTheme);
    applyThemeToDocument(nextTheme);

    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      void chrome.storage.local.set({ [THEME_STORAGE_KEY]: nextTheme });
    }
  }, []);

  const toggleTheme = useCallback(() => {
    persistTheme(themeMode === 'dark' ? 'light' : 'dark');
  }, [persistTheme, themeMode]);

  return {
    themeMode,
    setThemeMode: persistTheme,
    toggleTheme,
  };
}
