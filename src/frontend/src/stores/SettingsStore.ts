// Settings store: app init state and the light/dark theme (MyWE light is the default).
import { createRoot, createSignal } from 'solid-js';

export type ThemeMode = 'light' | 'dark';
export type InitState = 'uninitialized' | 'loading' | 'ready' | 'error';

/** Same key and default as the pre-paint script in index.html, which avoids a theme flash. */
const THEME_STORAGE_KEY = 'netninja.theme';
const DEFAULT_THEME: ThemeMode = 'light';

interface SettingsStore {
  initState: () => InitState;
  themeMode: () => ThemeMode;
  load: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const readStoredTheme = (): ThemeMode => {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
};

const applyTheme = (mode: ThemeMode) => {
  const root = document.documentElement;
  root.classList.remove(mode === 'dark' ? 'light' : 'dark');
  root.classList.add(mode);
};

function createSettingsStore(): SettingsStore {
  return createRoot(() => {
    const [initState, setInitState] = createSignal<InitState>('uninitialized');
    const [themeMode, setThemeModeSignal] = createSignal<ThemeMode>(readStoredTheme());
    applyTheme(themeMode());

    const setThemeMode = (mode: ThemeMode) => {
      setThemeModeSignal(mode);
      applyTheme(mode);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, mode);
      } catch {
        /* localStorage unavailable — theme still applies for this session */
      }
    };

    return {
      initState,
      themeMode,
      async load() {
        if (initState() !== 'uninitialized') return;
        setInitState('ready');
      },
      setThemeMode,
      toggleTheme: () => setThemeMode(themeMode() === 'dark' ? 'light' : 'dark'),
    };
  });
}

let storeInstance: SettingsStore | null = null;

export function getSettingsStore(): SettingsStore {
  if (!storeInstance) {
    storeInstance = createSettingsStore();
  }
  return storeInstance;
}
