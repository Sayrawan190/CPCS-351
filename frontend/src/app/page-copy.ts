import { useAppearance } from './appearance-context';

export type Bilingual = readonly [english: string, arabic: string];

export function useCopy() {
  const { language } = useAppearance();
  return (text: Bilingual) => text[language === 'ar' ? 1 : 0];
}
