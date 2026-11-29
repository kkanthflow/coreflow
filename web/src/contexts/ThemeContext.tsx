import React, { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: Theme;
  resolvedTheme: 'light' | 'dark';
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}


/** Light unless the person chose a theme themselves. Earlier builds stored 'system' automatically. */
function initialTheme(): 'light' | 'dark' | 'system' {
  if (typeof window === 'undefined') return 'light';
  const saved = localStorage.getItem('app-theme');
  if (saved === 'light' || saved === 'dark') return saved;
  if (saved === 'system' && localStorage.getItem('app-theme-chosen')) return 'system';
  return 'light';
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(initialTheme);

  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() => {
    const t = initialTheme();
    if (t !== 'system') return t;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    localStorage.setItem('app-theme', theme);
    
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    const updateTheme = () => {
      const isDark = theme === 'dark' || (theme === 'system' && mediaQuery.matches);
      const resolved = isDark ? 'dark' : 'light';
      setResolvedTheme(resolved);

      const doc = document.documentElement;
      if (isDark) {
        doc.classList.add('dark');
        doc.setAttribute('data-theme', 'dark');
      } else {
        doc.classList.remove('dark');
        doc.setAttribute('data-theme', 'light');
      }
    };

    updateTheme();

    const handleChange = () => {
      if (theme === 'system') {
        updateTheme();
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  // A theme picked here is announced so SettingsContext can save it to the account; a theme
  // applied there (profile page, account load) is announced back so this state stays in step.
  const setTheme = (newTheme: Theme) => {
    localStorage.setItem('app-theme-chosen', '1');
    setThemeState(newTheme);
    window.dispatchEvent(new CustomEvent('auvryn:theme-chosen', { detail: newTheme }));
  };

  // Flip what's on screen (on "match device" the stored value alone doesn't say which that is).
  const toggleTheme = () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');

  useEffect(() => {
    const onSync = (e: Event) => {
      const t = (e as CustomEvent<Theme>).detail;
      if (t === 'light' || t === 'dark' || t === 'system') setThemeState(t);
    };
    window.addEventListener('auvryn:theme-sync', onSync);
    return () => window.removeEventListener('auvryn:theme-sync', onSync);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
