import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ThemeMode = 'console' | 'alabaster';

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('sonaforge_theme');
      if (saved === 'console' || saved === 'alabaster') return saved;
    } catch {
      // ignore storage errors
    }
    return 'console';
  });

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    try {
      localStorage.setItem('sonaforge_theme', mode);
    } catch {
      // ignore
    }
  };

  const toggleTheme = () => setTheme(theme === 'console' ? 'alabaster' : 'console');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
