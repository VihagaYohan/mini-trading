import type { ThemeProviderProps } from './ThemeProvider.types';

/** Can be nested, for example for a preview in the other theme. */
export function ThemeProvider({ theme, language, children }: ThemeProviderProps) {
  return (
    <div
      className="contents"
      data-theme={theme}
      lang={language}
      dir={language === 'ar' ? 'rtl' : 'ltr'}
    >
      {children}
    </div>
  );
}
