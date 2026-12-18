import { afterEach, describe, expect, it, vi } from 'vitest';
import { type I18nStorage, createI18n, resolveLocale } from '../src/i18n/index';

function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  const storage: I18nStorage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: async (key, value) => void items.set(key, value),
  };
  return { items, storage };
}

const setup = async (locale: 'en' | 'ar' = 'en', storage = memoryStorage().storage) => {
  const onProblem = vi.fn();
  const i18n = await createI18n({ deviceLocales: [locale], storage, onProblem });
  return { i18n, t: i18n.t, onProblem };
};

const bundle = (messages: Record<string, string>, version = 1, locale = 'en') => ({
  locale,
  version,
  publishedAt: 0,
  messages,
});

const withoutIsolates = (text: string) => text.replace(/[\u2068\u2069]/g, '');

describe('language', () => {
  it.each([
    [['ar-AE', 'en-GB'], 'ar'],
    [['fr-FR', 'AR_eg'], 'ar'],
    [['en-US', 'ar'], 'en'],
    [['arn', 'fr'], 'en'],
    [[], 'en'],
  ])('%j → %s', (deviceLocales, expected) => {
    expect(resolveLocale(deviceLocales)).toBe(expected);
  });

  it('prefers the saved language over the device', async () => {
    const { storage } = memoryStorage();
    const first = await setup('en', storage);
    await first.i18n.setLocale('ar');
    expect(first.t('common.retry')).toBe('إعادة المحاولة');

    const second = await setup('en', storage);
    expect(second.i18n.locale).toBe('ar');
    expect(second.t('common.retry')).toBe('إعادة المحاولة');
  });

  it('ignores a saved language it does not support', async () => {
    const { storage } = memoryStorage({ 'i18n.locale': 'fr' });
    expect((await setup('ar', storage)).i18n.locale).toBe('ar');
  });
});

describe('texts', () => {
  it('knows its keys and their placeholders at compile time', async () => {
    const { t } = await setup();
    // @ts-expect-error unknown key
    t('common.nope');
    // @ts-expect-error `query` is missing
    t('markets.search.empty');
    // @ts-expect-error wrong placeholder
    t('markets.search.empty', { text: 'x' });
    const text: string = t('markets.search.empty', { query: 'xyz' });
    expect(text).toBe('No stocks match “xyz”');
  });

  it('picks the English plural', async () => {
    const { t } = await setup();
    expect([0, 1, 3].map((count) => t('watchlist.synced', { count }))).toEqual([
      '0 stocks synced',
      '1 stock synced',
      '3 stocks synced',
    ]);
  });

  it('picks every Arabic plural', async () => {
    const { t } = await setup('ar');
    const texts = [0, 1, 2, 3, 11, 100].map((count) => t('watchlist.synced', { count }));
    expect(texts.map(withoutIsolates)).toEqual([
      'لم تتم مزامنة أي سهم',
      'تمت مزامنة سهم واحد',
      'تمت مزامنة سهمين',
      'تمت مزامنة 3 أسهم',
      'تمت مزامنة 11 سهمًا',
      'تمت مزامنة 100 سهم',
    ]);
  });

  it('isolates values in Arabic so prices keep their order', async () => {
    const values = { symbol: 'AAPL', name: 'Apple', price: '$189.20', percent: '1.20%' };
    const arabic = await setup('ar');
    expect(arabic.t('stock.spoken.up', values)).toBe(
      '\u2068AAPL\u2069، \u2068Apple\u2069، \u2068$189.20\u2069، ارتفاع بنسبة \u20681.20%\u2069',
    );
    const english = await setup('en');
    expect(english.t('stock.spoken.up', values)).toBe('AAPL, Apple, $189.20, up 1.20%');
  });

  it('shows values as they are: no HTML escaping, no lookups inside them', async () => {
    const { t } = await setup();
    const query = '<b>A&B</b> $t(common.retry) {{name}}';
    expect(t('markets.search.empty', { query })).toBe(`No stocks match “${query}”`);
  });
});

describe('texts from the CMS', () => {
  it('replace the built-in ones and tell the UI to render again', async () => {
    const { i18n, t } = await setup();
    const rerender = vi.fn();
    i18n.instance.store.on('added', rerender);
    const messages = { 'common.retry': 'Try again', 'watchlist.synced_other': 'Saved {{count}}' };
    expect(await i18n.applyBundle(bundle(messages))).toEqual({ status: 'applied', skipped: [] });
    expect(t('common.retry')).toBe('Try again');
    expect(t('watchlist.synced', { count: 3 })).toBe('Saved 3');
    expect(t('common.cancel')).toBe('Cancel');
    expect(rerender).toHaveBeenCalledOnce();
    expect(i18n.instance.options.react).toEqual({ bindI18nStore: 'added' });
  });

  it('go back to the built-in text when a newer release drops a key', async () => {
    const { i18n, t } = await setup();
    await i18n.applyBundle(bundle({ 'common.retry': 'Try again' }, 1));
    await i18n.applyBundle(bundle({ 'common.cancel': 'Stop' }, 2));
    expect([t('common.retry'), t('common.cancel')]).toEqual(['Retry', 'Stop']);
  });

  it('ignore an older or repeated release, per language', async () => {
    const { i18n, t } = await setup();
    await i18n.applyBundle(bundle({ 'common.retry': 'New' }, 5));
    for (const version of [4, 5]) {
      const result = await i18n.applyBundle(bundle({ 'common.retry': 'Old' }, version));
      expect(result).toEqual({ status: 'outdated' });
    }
    const arabic = await i18n.applyBundle(bundle({ 'common.retry': 'أعد' }, 1, 'ar'));
    expect(arabic.status).toBe('applied');
    expect(t('common.retry')).toBe('New');
  });

  it.each([
    ['markets.search.empty', '{{query, number}}'],
    ['markets.search.empty', '{{- query}}'],
    ['markets.search.empty', 'No match for {{query'],
    ['markets.search.empty', 'No match'],
    ['markets.search.empty', '{{query}} {{first-name}}'],
    ['common.cancel', 'Cancel {{what}}'],
    ['common.retry', ' '],
    ['common.undo', '$t(common.undo)'],
    ['watchlist.synced_many', 'أسهم'],
    ['common.fromTheFuture', 'New'],
    ['constructor', 'x'],
  ])('skip %s: %j, and apply the rest', async (key, message) => {
    const { i18n, t, onProblem } = await setup('ar');
    const before = i18n.instance.getResource('ar', 'translation', key) as unknown;
    const messages = { [key]: message, 'common.close': 'تم' };
    const result = await i18n.applyBundle(bundle(messages, 1, 'ar'));
    expect(result).toEqual({ status: 'applied', skipped: [key] });
    expect(i18n.instance.getResource('ar', 'translation', key)).toBe(before);
    expect(t('common.close')).toBe('تم');
    expect(onProblem).toHaveBeenCalledOnce();
  });

  it('may leave the number out where a plural form means one number', async () => {
    const { i18n, t } = await setup();
    const result = await i18n.applyBundle(bundle({ 'watchlist.synced_one': 'One stock synced' }));
    expect(result).toEqual({ status: 'applied', skipped: [] });
    expect(t('watchlist.synced', { count: 1 })).toBe('One stock synced');
  });

  it.each([null, 'text', {}, bundle({}, 0), bundle({}, 1, 'fr')])(
    'reject the invalid bundle %j',
    async (input) => {
      const { i18n, t, onProblem } = await setup();
      expect(await i18n.applyBundle(input)).toEqual({ status: 'invalid' });
      expect(t('common.retry')).toBe('Retry');
      expect(onProblem).toHaveBeenCalledOnce();
    },
  );

  it('survive a restart', async () => {
    const { storage } = memoryStorage();
    const first = await setup('ar', storage);
    await first.i18n.applyBundle(bundle({ 'common.retry': 'أعد' }, 3, 'ar'));
    const second = await setup('ar', storage);
    expect(second.t('common.retry')).toBe('أعد');
    const older = await second.i18n.applyBundle(bundle({ 'common.retry': 'قديم' }, 2, 'ar'));
    expect(older).toEqual({ status: 'outdated' });
  });
});

describe('when the platform fails', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('starts and keeps working without storage', async () => {
    const fail = () => Promise.reject(new Error('disk full'));
    const { i18n, t, onProblem } = await setup('ar', { getItem: fail, setItem: fail });
    expect(t('common.retry')).toBe('إعادة المحاولة');
    await i18n.setLocale('en');
    await i18n.applyBundle(bundle({ 'common.retry': 'Try again' }));
    expect(t('common.retry')).toBe('Try again');
    expect(onProblem).toHaveBeenCalledTimes(5);
  });

  it.each(['{broken', '{"version":"x"}'])('ignores the damaged saved texts %s', async (saved) => {
    const { storage } = memoryStorage({ 'i18n.bundle.en': saved });
    const { t, onProblem } = await setup('en', storage);
    expect(t('common.retry')).toBe('Retry');
    expect(onProblem).toHaveBeenCalledOnce();
  });

  it('reports an engine without plural rules', async () => {
    vi.stubGlobal('Intl', { NumberFormat: Intl.NumberFormat });
    const { onProblem } = await setup();
    expect(onProblem).toHaveBeenCalledWith(expect.stringContaining('Intl.PluralRules'));
  });
});
