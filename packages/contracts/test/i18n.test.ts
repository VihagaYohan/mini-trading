import { describe, expect, it } from 'vitest';
import { placeholdersOf, translationBundleSchema, translationSchema } from '../src/index';

const accepts = (key: string, en: string, ar: string) =>
  translationSchema.safeParse({ key, en, ar }).success;

describe('translations', () => {
  it('finds placeholders once each, in any spacing', () => {
    expect(placeholdersOf('{{ total }} of {{count}} and {{count}}')).toEqual(['count', 'total']);
  });

  it('needs the same placeholders in both languages, in any order', () => {
    const key = 'detail.chart.summary';
    expect(accepts(key, '{{from}} to {{to}}', 'من {{from}} إلى {{to}}')).toBe(true);
    expect(accepts(key, '{{from}} to {{to}}', '{{to}} ← {{from}}')).toBe(true);
    expect(accepts(key, 'Up {{change}}', 'ارتفاع')).toBe(false);
    expect(accepts(key, 'Up {{change}}', 'ارتفاع {{chnage}}')).toBe(false);
  });

  it('needs a namespaced key and both texts', () => {
    expect(accepts('common.retry', 'Retry', 'إعادة المحاولة')).toBe(true);
    expect(accepts('retry', 'Retry', 'إعادة المحاولة')).toBe(false);
    expect(accepts('common.retry', 'Retry', '')).toBe(false);
  });

  it('downloads one language, even with a key it would not publish', () => {
    const bundle = {
      locale: 'ar',
      version: 3,
      publishedAt: 1,
      messages: { 'common.retry': 'إعادة المحاولة', legacy_key: 'قديم' },
    };
    expect(translationBundleSchema.parse(JSON.parse(JSON.stringify(bundle)))).toEqual(bundle);
    expect(translationBundleSchema.safeParse({ ...bundle, locale: 'fr' }).success).toBe(false);
  });
});
