import { describe, expect, it } from 'vitest';
import {
  placeholdersOf,
  toMessages,
  translationBundleSchema,
  translationSchema,
} from '../src/index';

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

  it('checks placeholders that have a format, and rejects broken ones', () => {
    expect(accepts('common.price', '{{price, number}}', 'السعر')).toBe(false);
    expect(accepts('common.price', '{{price, number}}', '{{price, number}} السعر')).toBe(true);
    expect(accepts('common.price', '{{price}', '{{price}')).toBe(false);
  });

  describe('plurals', () => {
    const synced = {
      key: 'auth.synced',
      en: { one: 'One stock synced', other: '{{count}} stocks synced' },
      ar: {
        zero: 'لم تتم مزامنة أي سهم',
        one: 'تمت مزامنة سهم واحد',
        two: 'تمت مزامنة سهمين',
        few: 'تمت مزامنة {{count}} أسهم',
        many: 'تمت مزامنة {{count}} سهمًا',
        other: 'تمت مزامنة {{count}} سهم',
      },
    };
    const valid = (translation: unknown) => translationSchema.safeParse(translation).success;

    it('lets a form say the number in words', () => {
      expect(translationSchema.parse(synced)).toEqual(synced);
    });

    it('needs every form of each language, and plural in both', () => {
      const withoutDual = { ...synced.ar, two: undefined };
      expect(valid({ ...synced, ar: withoutDual })).toBe(false);
      expect(valid({ ...synced, ar: 'نص' })).toBe(false);
    });

    it('needs {{count}} in forms that cover many numbers', () => {
      expect(valid({ ...synced, en: { ...synced.en, other: 'Stocks synced' } })).toBe(false);
      for (const form of ['few', 'many', 'other']) {
        expect(valid({ ...synced, ar: { ...synced.ar, [form]: 'أسهم' } })).toBe(false);
      }
    });

    it('still needs the other placeholders in every form', () => {
      const en = { one: 'One stock in {{list}}', other: '{{count}} stocks in {{list}}' };
      expect(valid({ ...synced, en })).toBe(false);
    });

    it('becomes i18next keys, which match what Intl picks for a number', () => {
      const messages = toMessages(translationSchema.parse(synced), 'ar');
      const pick = (count: number) =>
        messages[`auth.synced_${new Intl.PluralRules('ar').select(count)}`];
      expect([0, 1, 2, 3, 11, 100].map(pick)).toEqual(Object.values(synced.ar));
      expect(toMessages({ key: 'common.ok', en: 'OK', ar: 'حسنًا' }, 'en')).toEqual({
        'common.ok': 'OK',
      });
    });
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
