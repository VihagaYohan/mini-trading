import {
  LOCALES,
  type Locale,
  SINGLE_NUMBER_FORMS,
  type TranslationBundle,
  localeSchema,
  messageSchema,
  placeholdersOf,
  translationBundleSchema,
} from '@mini/contracts';
import { type TFunction, type i18n as I18nextInstance, createInstance } from 'i18next';
import { isRTL } from './direction';
import {
  type EnglishMessages,
  defaultMessages,
  knownPlaceholders,
  splitPluralForm,
} from './messages';

const NAMESPACE = 'translation';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    // Keys are flat, as in the CMS: dots and colons have no meaning to i18next.
    keySeparator: false;
    nsSeparator: false;
    resources: { translation: EnglishMessages };
  }
}

type MaybePromise<T> = T | Promise<T>;

/**
 * `localStorage` on web, AsyncStorage or similar on native. It may fail, but it must answer:
 * `createI18n` waits for it before the first render.
 */
export interface I18nStorage {
  getItem(key: string): MaybePromise<string | null>;
  setItem(key: string, value: string): MaybePromise<void>;
}

export interface I18nOptions {
  /** Preferred languages from the device or browser, best first: `['ar-AE', 'en-GB']`. */
  deviceLocales: readonly string[];
  storage: I18nStorage;
  /** For logging. The app keeps working after every problem reported here. */
  onProblem?: (problem: string, cause?: unknown) => void;
}

export type ApplyResult =
  /** `skipped` lists keys whose CMS text was not usable; they show the built-in text. */
  { status: 'applied'; skipped: string[] } | { status: 'outdated' | 'invalid' };

export interface I18n {
  /** For `react-i18next`, which re-renders when the language or the texts change. */
  readonly instance: I18nextInstance;
  readonly t: TFunction;
  readonly locale: Locale;
  /** Changes and saves the language. The app applies the new text direction itself. */
  setLocale(locale: Locale): Promise<void>;
  /** Puts texts published in the CMS over the built-in ones, now and after a restart. */
  applyBundle(bundle: unknown): Promise<ApplyResult>;
}

const LOCALE_KEY = 'i18n.locale';
const bundleKey = (locale: Locale) => `i18n.bundle.${locale}`;

/** `['fr-FR', 'ar-EG']` → `'ar'` */
export function resolveLocale(deviceLocales: readonly string[]): Locale {
  for (const tag of deviceLocales) {
    const language = localeSchema.safeParse(tag.toLowerCase().split(/[-_]/)[0]);
    if (language.success) return language.data;
  }
  return 'en';
}

/** Why an app cannot show this text, or null when it can. */
function problemWith(key: string, message: string, locale: Locale): string | null {
  if (!Object.hasOwn(defaultMessages[locale], key)) return 'unknown key';
  const { error } = messageSchema.safeParse(message);
  if (error) return error.issues.map((issue) => issue.message).join(', ');

  const { base, form } = splitPluralForm(key);
  const expected = [...(knownPlaceholders.get(base) ?? [])];
  const used = placeholdersOf(message);
  const unknown = used.filter((name) => !expected.includes(name));
  if (unknown.length) return `unknown placeholder ${unknown.join(', ')}`;
  // "One stock synced" may leave the number out.
  const optional = form && SINGLE_NUMBER_FORMS.includes(form) ? 'count' : null;
  const missing = expected.filter((name) => name !== optional && !used.includes(name));
  return missing.length ? `missing placeholder ${missing.join(', ')}` : null;
}

export async function createI18n({
  deviceLocales,
  storage,
  onProblem = () => {},
}: I18nOptions): Promise<I18n> {
  const read = async (key: string) => {
    try {
      return await storage.getItem(key);
    } catch (cause) {
      onProblem(`Could not read ${key}`, cause);
      return null;
    }
  };
  const write = async (key: string, value: string) => {
    try {
      await storage.setItem(key, value);
    } catch (cause) {
      onProblem(`Could not save ${key}`, cause);
    }
  };

  // i18next falls back without a warning, and Arabic plurals would be wrong. The fix is a polyfill
  // such as @formatjs/intl-pluralrules, loaded by the app before this call.
  if (!('PluralRules' in Intl)) onProblem('Intl.PluralRules is missing: plurals will be wrong');

  const instance = createInstance();
  const versions: Partial<Record<Locale, number>> = {};

  const show = ({ locale, version, messages }: TranslationBundle): ApplyResult => {
    if (version <= (versions[locale] ?? 0)) return { status: 'outdated' };
    versions[locale] = version;

    const overrides: Record<string, string> = {};
    const skipped: string[] = [];
    for (const [key, message] of Object.entries(messages)) {
      const problem = problemWith(key, message, locale);
      if (!problem) overrides[key] = message;
      else {
        skipped.push(key);
        onProblem(`Skipped ${locale} text ${key}: ${problem}`);
      }
    }
    // The built-in texts come first, so a key that left the bundle goes back to its default.
    instance.addResourceBundle(locale, NAMESPACE, { ...defaultMessages[locale], ...overrides });
    return { status: 'applied', skipped };
  };

  const savedLocale = localeSchema.safeParse(await read(LOCALE_KEY));
  await instance.init({
    lng: savedLocale.success ? savedLocale.data : resolveLocale(deviceLocales),
    fallbackLng: 'en',
    supportedLngs: [...LOCALES],
    resources: {
      en: { [NAMESPACE]: defaultMessages.en },
      ar: { [NAMESPACE]: defaultMessages.ar },
    },
    keySeparator: false,
    nsSeparator: false,
    interpolation: {
      // Not HTML escaping, which React already does. In Arabic, invisible isolates (FSI … PDI)
      // keep the order of characters in a price or ticker inside right-to-left text.
      escape: (value: string) =>
        isRTL(instance.language as Locale) ? `\u2068${value}\u2069` : value,
    },
    // `added` is emitted by addResourceBundle: components re-render when CMS texts arrive.
    react: { bindI18nStore: 'added' },
  });

  for (const locale of LOCALES) {
    const saved = await read(bundleKey(locale));
    if (saved === null) continue;
    try {
      show(translationBundleSchema.parse(JSON.parse(saved)));
    } catch (cause) {
      onProblem(`Ignored the saved ${locale} texts`, cause);
    }
  }

  return {
    instance,
    t: instance.t,
    get locale() {
      return instance.language as Locale;
    },
    async setLocale(locale) {
      await instance.changeLanguage(locale);
      await write(LOCALE_KEY, locale);
    },
    async applyBundle(input) {
      const bundle = translationBundleSchema.safeParse(input);
      if (!bundle.success) {
        onProblem('Ignored an invalid translation bundle', bundle.error);
        return { status: 'invalid' };
      }
      const result = show(bundle.data);
      if (result.status === 'applied') {
        await write(bundleKey(bundle.data.locale), JSON.stringify(bundle.data));
      }
      return result;
    },
  };
}
