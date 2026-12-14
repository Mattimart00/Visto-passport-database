import { createContext, useContext, useEffect, useState } from 'react';
import { Moon, Palette, Sun } from 'lucide-react';

const THEME_STORAGE_KEY = 'passport_theme';
const VALID_THEMES = new Set(['dark', 'light', 'colorful']);

const THEME_META_COLORS = {
  dark: '#11131A',
  light: '#f8fafc',
  colorful: '#1e1b4b',
};

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return VALID_THEMES.has(saved) ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    const safeTheme = VALID_THEMES.has(theme) ? theme : 'dark';
    document.documentElement.setAttribute('data-theme', safeTheme);
    document.documentElement.classList.toggle('dark', safeTheme !== 'light');

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_META_COLORS[safeTheme]);
    }

    try {
      localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, [theme]);

  const setTheme = (nextTheme) => {
    if (VALID_THEMES.has(nextTheme)) {
      setThemeState(nextTheme);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

const THEME_OPTIONS = [
  { id: 'dark', label: 'Notte', Icon: Moon },
  { id: 'light', label: 'Giorno', Icon: Sun },
  { id: 'colorful', label: 'Colorful', Icon: Palette },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="group"
      aria-label="Seleziona tema"
      className="inline-flex items-center p-0.5 rounded-sm bg-surface-container-lowest border border-outline-variant shrink-0"
    >
      {THEME_OPTIONS.map(({ id, label, Icon }) => {
        const active = theme === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setTheme(id)}
            aria-pressed={active}
            aria-label={label}
            title={label}
            className={`inline-flex items-center justify-center gap-1 px-2 py-1 min-h-[32px] sm:min-h-[28px] rounded-sm font-label text-label-sm transition-colors duration-state-change ease-state-change whitespace-nowrap ${
              active
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
