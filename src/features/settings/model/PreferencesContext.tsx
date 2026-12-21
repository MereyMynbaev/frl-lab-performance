import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useLocalStorage } from '@/shared/hooks';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface Preferences {
  theme: ThemePreference;
  compact: boolean;
  reducedMotion: boolean;
}

interface PreferencesContextValue {
  preferences: Preferences;
  resolvedTheme: 'light' | 'dark';
  update: (patch: Partial<Preferences>) => void;
  reset: () => void;
}

const DEFAULTS: Preferences = { theme: 'system', compact: false, reducedMotion: false };

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

const prefersDark = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

/**
 * UI preferences live in React Context, not Redux: they are purely client-side,
 * change rarely, need no async logic and are consumed by the whole tree (theme).
 */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useLocalStorage<Preferences>('frl-lab.preferences', DEFAULTS);
  const preferences = useMemo(() => ({ ...DEFAULTS, ...stored }), [stored]);
  const resolvedTheme = preferences.theme === 'system' ? (prefersDark() ? 'dark' : 'light') : preferences.theme;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.density = preferences.compact ? 'compact' : 'comfortable';
    root.dataset.motion = preferences.reducedMotion ? 'reduced' : 'full';
  }, [resolvedTheme, preferences.compact, preferences.reducedMotion]);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      preferences,
      resolvedTheme,
      update: (patch) => setStored((prev) => ({ ...prev, ...patch })),
      reset: () => setStored(DEFAULTS),
    }),
    [preferences, resolvedTheme, setStored],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside <PreferencesProvider>');
  return ctx;
}
