import { createI18n, type I18n } from '@mini/core/i18n';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';

const I18nContext = createContext<I18n | null>(null);

const storage = {
  getItem: async (key: string) => localStorage.getItem(key),
  setItem: async (key: string, value: string) => localStorage.setItem(key, value),
};

export function I18nProvider({ children }: PropsWithChildren) {
  const [i18n, setI18n] = useState<I18n | null>(null);
  const [, refresh] = useState(0);

  useEffect(() => {
    let mounted = true;
    void createI18n({
      deviceLocales: navigator.languages.length ? navigator.languages : [navigator.language],
      storage,
      onProblem: (problem, cause) => console.warn(`[i18n] ${problem}`, cause),
    }).then((instance) => {
      if (mounted) setI18n(instance);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!i18n) return undefined;
    const update = () => refresh((value) => value + 1);
    i18n.instance.on('languageChanged', update);
    i18n.instance.store.on('added', update);
    return () => {
      i18n.instance.off('languageChanged', update);
      i18n.instance.store.off('added', update);
    };
  }, [i18n]);

  return <I18nContext value={i18n}>{i18n ? children : null}</I18nContext>;
}

export function useAppI18n() {
  const i18n = useContext(I18nContext);
  if (!i18n) throw new Error('useAppI18n must be used below I18nProvider');
  return i18n;
}
