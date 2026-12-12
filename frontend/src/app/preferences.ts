export type Theme = 'light' | 'dark';
export type Language = 'en' | 'ar';

export function readPreference(key: 'theme' | 'language') {
  try {
    return window.localStorage.getItem('predictai.' + key);
  } catch {
    return null;
  }
}

export function storePreference(key: 'theme' | 'language', value: string) {
  try {
    window.localStorage.setItem('predictai.' + key, value);
  } catch {
    // The current tab can still apply the preference.
  }
}

export function initialTheme(): Theme {
  const saved = readPreference('theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function initialLanguage(): Language {
  return readPreference('language') === 'ar' ? 'ar' : 'en';
}
