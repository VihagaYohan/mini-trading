import type { ReactNode } from 'react';

export type ThemeName = 'light' | 'dark';
export type Language = 'en' | 'ar';

export interface ThemeProviderProps {
  /** Resolve "system" in the app. */
  theme: ThemeName;
  /** Chooses the fonts. On the web it also sets the direction; on native that is up to the app. */
  language: Language;
  children?: ReactNode;
}
