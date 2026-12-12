import { createContext, useContext } from 'react';
import type { MessageKey } from './messages';
import type { Language, Theme } from './preferences';

export const AppearanceContext = createContext<{
  theme: Theme;
  language: Language;
  t: (key: MessageKey) => string;
  toggleTheme: () => void;
  toggleLanguage: () => void;
} | null>(null);

export function useAppearance() {
  const appearance = useContext(AppearanceContext);
  if (!appearance) throw new Error('AppearanceProvider is required.');
  return appearance;
}
