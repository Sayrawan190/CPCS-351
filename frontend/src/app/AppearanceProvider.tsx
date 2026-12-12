import { useLayoutEffect, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { flushSync } from 'react-dom';
import { AppearanceContext } from './appearance-context';
import { messages } from './messages';
import { initialLanguage, initialTheme, storePreference } from './preferences';

export function AppearanceProvider({ children }: PropsWithChildren) {
  const [theme, setTheme] = useState(initialTheme);
  const [language, setLanguage] = useState(initialLanguage);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [theme, language]);

  return (
    <AppearanceContext.Provider
      value={{
        theme,
        language,
        t: (key) => messages[language][key],
        toggleTheme: () => {
          const next = theme === 'light' ? 'dark' : 'light';
          storePreference('theme', next);
          const apply = () => flushSync(() => setTheme(next));
          const reduced = window.matchMedia?.(
            '(prefers-reduced-motion: reduce)',
          ).matches;
          if (typeof document.startViewTransition === 'function' && !reduced)
            document.startViewTransition(apply);
          else apply();
        },
        toggleLanguage: () => {
          const next = language === 'en' ? 'ar' : 'en';
          setLanguage(next);
          storePreference('language', next);
        },
      }}
    >
      {children}
    </AppearanceContext.Provider>
  );
}
