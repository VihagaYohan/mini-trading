import { z } from 'zod';
import { type Locale, localeSchema, timeSchema } from './primitives';

/** `namespace.key`, at least two parts: `markets.search.placeholder` */
export const translationKeySchema = z
  .string()
  .regex(/^[a-z][a-zA-Z0-9]*(?:\.[a-zA-Z0-9]+)+$/, 'Expected a key such as markets.search.title');

/**
 * Only `{{name}}`. i18next also knows `{{price, number}}` and `{{- name}}`, but apps pass values
 * that are already formatted (a second format shows NaN), and `-` switches off the isolation that
 * keeps prices readable inside Arabic text.
 */
const PLACEHOLDER = /\{\{\s*(\w+)\s*\}\}/g;

/** `'{{count}} of {{total}}'` → `['count', 'total']` */
export const placeholdersOf = (message: string): string[] =>
  [...new Set([...message.matchAll(PLACEHOLDER)].map(([, name]) => name ?? ''))].sort();

/** One text in one language. The CMS, `pnpm i18n:check` and the apps all use this rule. */
export const messageSchema = z
  .string()
  .regex(/\S/, 'Text is missing')
  .refine(
    (message) => !/\{\{|\}\}/.test(message.replace(PLACEHOLDER, '')),
    'Placeholders must look like {{name}}',
  )
  // i18next would insert another text here, which could loop.
  .refine((message) => !message.includes('$t('), 'Texts cannot include other texts');

/** The plural forms each language has (CLDR). i18next picks one from `count`. */
export const PLURAL_FORMS = {
  en: ['one', 'other'],
  ar: ['zero', 'one', 'two', 'few', 'many', 'other'],
} as const satisfies Record<Locale, readonly string[]>;

const simpleTranslationSchema = z
  .object({ key: translationKeySchema, en: messageSchema, ar: messageSchema })
  .refine(({ en, ar }) => placeholdersOf(en).join() === placeholdersOf(ar).join(), {
    path: ['ar'],
    message: 'English and Arabic must use the same {{placeholders}}',
  });

const withoutCount = (message: string) =>
  placeholdersOf(message)
    .filter((name) => name !== 'count')
    .join();

/**
 * These forms stand for one number each and may say it in words: "سهمان" means two stocks. The
 * others cover many numbers and must show `{{count}}`.
 */
export const SINGLE_NUMBER_FORMS: readonly string[] = ['zero', 'one', 'two'];

const pluralTranslationSchema = z
  .object({
    key: translationKeySchema,
    en: z.record(z.enum(PLURAL_FORMS.en), messageSchema),
    ar: z.record(z.enum(PLURAL_FORMS.ar), messageSchema),
  })
  .superRefine(({ en, ar }, context) => {
    const expected = withoutCount(en.other);
    for (const [locale, forms] of Object.entries({ en, ar })) {
      for (const [form, message] of Object.entries(forms)) {
        const report = (problem: string) =>
          context.addIssue({ code: 'custom', path: [locale, form], message: problem });
        if (withoutCount(message) !== expected) {
          report('Every form must use the same {{placeholders}}, apart from {{count}}');
        }
        if (!SINGLE_NUMBER_FORMS.includes(form) && !placeholdersOf(message).includes('count')) {
          report('This form covers many numbers, so it must show {{count}}');
        }
      }
    }
  });

/** One string as the CMS edits and publishes it: plain in both languages, or plural in both. */
export const translationSchema = z.union([simpleTranslationSchema, pluralTranslationSchema]);
export type Translation = z.infer<typeof translationSchema>;

/** Bundle entries for one string, with i18next's plural keys: `auth.synced_few`. */
export function toMessages({ key, ...texts }: Translation, locale: Locale): Record<string, string> {
  const text = texts[locale];
  if (typeof text === 'string') return { [key]: text };
  return Object.fromEntries(
    Object.entries(text).map(([form, message]) => [`${key}_${form}`, message]),
  );
}

/**
 * Every published string in one language, as an app downloads it. Keys are not checked here: one
 * odd key must not cost the app its whole language.
 */
export const translationBundleSchema = z.object({
  locale: localeSchema,
  /** Counts translation releases. */
  version: z.int().positive(),
  publishedAt: timeSchema,
  messages: z.record(z.string(), z.string()),
});
export type TranslationBundle = z.infer<typeof translationBundleSchema>;
