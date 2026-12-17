import { type Locale, placeholdersOf } from '@mini/contracts';
import ar from './locales/ar/index';
import en from './locales/en/index';

export const namespaces = { en, ar };

type UnionToIntersection<U> = (U extends unknown ? (value: U) => void : never) extends (
  value: infer I,
) => void
  ? I
  : never;
type EnglishNamespaces = typeof en;

/** Every English text by key, as literal types: i18next reads keys and placeholders from it. */
export type EnglishMessages = {
  [K in keyof UnionToIntersection<EnglishNamespaces[keyof EnglishNamespaces]>]: UnionToIntersection<
    EnglishNamespaces[keyof EnglishNamespaces]
  >[K];
};

const merge = (texts: Record<string, Record<string, string>>): Record<string, string> =>
  Object.assign({}, ...Object.values(texts));

/** The texts built into the app, by full key (`markets.search.results_few`). */
export const defaultMessages: Record<Locale, Record<string, string>> = {
  en: merge(en),
  ar: merge(ar),
};

/** `watchlist.synced_few` → `{ base: 'watchlist.synced', form: 'few' }` */
export function splitPluralForm(key: string): { base: string; form: string | null } {
  const [, base, form] = /^(.*)_(zero|one|two|few|many|other)$/.exec(key) ?? [];
  return base && form ? { base, form } : { base: key, form: null };
}

/** The placeholders the app fills in for each key, without plural form. */
export const knownPlaceholders = new Map<string, Set<string>>();
for (const [key, text] of Object.entries(defaultMessages.en)) {
  const { base } = splitPluralForm(key);
  const known = knownPlaceholders.get(base) ?? new Set();
  for (const name of placeholdersOf(text)) known.add(name);
  knownPlaceholders.set(base, known);
}
