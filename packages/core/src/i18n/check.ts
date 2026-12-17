import {
  type Locale,
  PLURAL_FORMS,
  translationBundleSchema,
  translationSchema,
} from '@mini/contracts';
import { splitPluralForm } from './messages';

type Namespaces = Record<string, Record<string, string>>;
type Text = string | Record<string, string>;

const ARABIC_INDIC_DIGITS = /[٠-٩۰-۹]/;

/** Plural entries become one text with several forms, as the CMS stores them. */
function groupPlurals(messages: Record<string, string>) {
  const texts = new Map<string, Text>();
  const conflicts = new Set<string>();
  for (const [key, message] of Object.entries(messages)) {
    const { base, form } = splitPluralForm(key);
    const existing = texts.get(base);
    if (existing !== undefined && (form === null || typeof existing === 'string')) {
      conflicts.add(base);
      continue;
    }
    texts.set(base, form === null ? message : { ...(existing ?? {}), [form]: message });
  }
  return { texts, conflicts };
}

const describe = (locale: Locale) => (locale === 'en' ? 'English' : 'Arabic');

/** Everything that stops the built-in texts from shipping. Used by `pnpm i18n:check`. */
export function findProblems(namespaces: Record<Locale, Namespaces>): string[] {
  const problems: string[] = [];
  const grouped = { en: new Map<string, Text>(), ar: new Map<string, Text>() };

  for (const locale of ['en', 'ar'] as const) {
    for (const [namespace, messages] of Object.entries(namespaces[locale])) {
      for (const [key, message] of Object.entries(messages)) {
        if (!key.startsWith(`${namespace}.`)) {
          problems.push(`${key}: is in ${locale}/${namespace}.ts but belongs to another file`);
        }
        if (ARABIC_INDIC_DIGITS.test(message)) problems.push(`${key}: use Western digits (0-9)`);
      }
      const { texts, conflicts } = groupPlurals(messages);
      for (const [key, text] of texts) grouped[locale].set(key, text);
      for (const key of conflicts) {
        problems.push(`${key}: is both a plain text and a plural in ${describe(locale)}`);
      }
    }
    const bundle = {
      locale,
      version: 1,
      publishedAt: 0,
      messages: Object.assign({}, ...Object.values(namespaces[locale])) as unknown,
    };
    const result = translationBundleSchema.safeParse(bundle);
    for (const issue of result.error?.issues ?? []) {
      problems.push(`${locale} bundle, ${issue.path.join('.')}: ${issue.message}`);
    }
  }

  for (const key of new Set([...grouped.en.keys(), ...grouped.ar.keys()])) {
    const en = grouped.en.get(key);
    const ar = grouped.ar.get(key);
    if (en === undefined || ar === undefined) {
      problems.push(`${key}: missing in ${describe(en === undefined ? 'en' : 'ar')}`);
      continue;
    }
    if (typeof en !== typeof ar) {
      problems.push(`${key}: plural in one language only`);
      continue;
    }
    if (typeof en === 'object' && typeof ar === 'object') {
      const missing = [
        ...PLURAL_FORMS.en.filter((form) => !(form in en)).map((form) => `en _${form}`),
        ...PLURAL_FORMS.ar.filter((form) => !(form in ar)).map((form) => `ar _${form}`),
      ];
      if (missing.length) {
        problems.push(`${key}: missing plural forms: ${missing.join(', ')}`);
        continue;
      }
    }
    const result = translationSchema.safeParse({ key, en, ar });
    if (result.success) continue;
    // The schema is a union of plain and plural texts: report the branch that applies.
    const [issue] = result.error.issues;
    const branches = issue?.code === 'invalid_union' ? issue.errors : [result.error.issues];
    const branch = branches[typeof en === 'string' ? 0 : 1] ?? branches[0] ?? [];
    for (const { path, message } of branch) {
      problems.push(`${key}${path.length ? ` (${path.join('.')})` : ''}: ${message}`);
    }
  }
  return problems;
}
