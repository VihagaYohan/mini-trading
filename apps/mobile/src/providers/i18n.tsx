import { createI18n, type I18n } from '@mini/core/i18n';
import * as Localization from 'expo-localization';
import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';

import { syncLayoutDirection } from './direction';

const i18nStorage = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
};

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: PropsWithChildren) {
  const [i18n, setI18n] = useState<I18n | null>(null);

  useEffect(() => {
    let mounted = true;
    void createI18n({
      deviceLocales: Localization.getLocales().map(({ languageTag }) => languageTag),
      storage: i18nStorage,
      onProblem: (problem, cause) => {
        if (__DEV__) console.warn(`[i18n] ${problem}`, cause);
      },
    }).then((instance) => {
      // A reload is coming when the direction had to change: the old layout would only flash.
      if (mounted && !syncLayoutDirection(instance.locale)) setI18n(instance);
    });

    return () => {
      mounted = false;
    };
  }, []);

  // Translations published from the CMS arrive while the app runs: show them at once.
  const [, refresh] = useState(0);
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
