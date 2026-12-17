import { createContext, useContext, useLayoutEffect } from 'react';
import type { ThemeProviderProps } from './ThemeProvider.types';

const InsideProvider = createContext(false);

/**
 * Can be nested, for example for a preview in the other theme. The outermost one also sets the
 * attributes on <html>, for screen readers and for dialogs, which render outside of our element.
 */
export function ThemeProvider({ theme, language, children }: ThemeProviderProps) {
  const nested = useContext(InsideProvider);
  const dir = language === 'ar' ? 'rtl' : 'ltr';

  useLayoutEffect(() => {
    if (nested) return;
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.lang = language;
    root.dir = dir;
  }, [nested, theme, language, dir]);

  return (
    <InsideProvider value={true}>
      <div className="ui:contents" data-theme={theme} lang={language} dir={dir}>
        {children}
      </div>
    </InsideProvider>
  );
}
