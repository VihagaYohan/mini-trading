import { z } from 'zod';
import { localeSchema, timeSchema } from './primitives';

/** `namespace.key`, at least two parts: `markets.search.placeholder` */
export const translationKeySchema = z
  .string()
  .regex(/^[a-z][a-zA-Z0-9]*(?:\.[a-zA-Z0-9]+)+$/, 'Expected a key such as markets.search.title');

/** `'{{count}} of {{total}}'` → `['count', 'total']` */
export const placeholdersOf = (message: string): string[] =>
  [
    ...new Set([...message.matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)].map(([, name]) => name ?? '')),
  ].sort();

/** One string as the CMS edits and publishes it. */
export const translationSchema = z
  .object({ key: translationKeySchema, en: z.string().min(1), ar: z.string().min(1) })
  .refine(({ en, ar }) => placeholdersOf(en).join() === placeholdersOf(ar).join(), {
    path: ['ar'],
    message: 'English and Arabic must use the same {{placeholders}}',
  });
export type Translation = z.infer<typeof translationSchema>;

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
