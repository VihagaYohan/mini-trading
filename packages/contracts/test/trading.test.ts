import type { z } from 'zod';
import { describe, expect, it } from 'vitest';
import {
  candleSchema,
  errorResponseSchema,
  googleSignInRequestSchema,
  historyRequestSchema,
  httpsUrlSchema,
  mergeWatchlistRequestSchema,
  parseClientMessage,
  parseServerMessage,
  quoteSchema,
  refreshRequestSchema,
  sessionResponseSchema,
  stockListResponseSchema,
  symbolSchema,
  userSchema,
} from '../src/index';
import { quote, user } from './fixtures';

const accepts = (schema: z.ZodType, value: unknown) => schema.safeParse(value).success;

describe('market', () => {
  it.each([
    ['AAPL', true],
    ['BRK.B', true],
    ['aapl', false],
    ['', false],
    ['$item.symbol', false],
    ['../etc', false],
  ])('symbol %j: %s', (symbol, valid) => {
    expect(accepts(symbolSchema, symbol)).toBe(valid);
  });

  it.each([
    ['a negative price', { price: -1 }],
    ['a price sent as text', { price: '189.20' }],
    ['a fractional time', { time: 1.5 }],
    ['not a number', { price: NaN }],
  ])('rejects a quote with %s', (_case, change) => {
    expect(accepts(quoteSchema, quote)).toBe(true);
    expect(accepts(quoteSchema, { ...quote, ...change })).toBe(false);
  });

  it('reads a stock list and ignores fields added later', () => {
    const stock = { symbol: 'AAPL', name: 'Apple', exchange: 'NASDAQ', logoUrl: null };
    const response = { items: [{ stock, quote, sparkline: [187, 189.2] }] };
    const newer = { items: [{ ...response.items[0], sector: 'Technology' }], total: 1 };
    expect(stockListResponseSchema.parse(newer)).toEqual(response);
  });

  it('knows the five ranges', () => {
    for (const range of ['1D', '1W', '1M', '1Y', '5Y']) {
      expect(accepts(historyRequestSchema, { symbol: 'AAPL', range })).toBe(true);
    }
    expect(accepts(historyRequestSchema, { symbol: 'AAPL', range: '3M' })).toBe(false);
  });

  it('rejects a candle whose high or low is impossible', () => {
    const candle = { time: 0, open: 10, high: 12, low: 9, close: 11, volume: 5 };
    expect(accepts(candleSchema, candle)).toBe(true);
    expect(accepts(candleSchema, { ...candle, high: 10.5 })).toBe(false);
    expect(accepts(candleSchema, { ...candle, low: 10.5 })).toBe(false);
  });
});

describe('watchlist merge', () => {
  it('is limited in size', () => {
    const items = (count: number) =>
      Array.from({ length: count }, () => ({ symbol: 'AAPL', addedAt: 0 }));
    expect(accepts(mergeWatchlistRequestSchema, { items: items(200) })).toBe(true);
    expect(accepts(mergeWatchlistRequestSchema, { items: items(201) })).toBe(false);
  });
});

describe('auth', () => {
  const session = { user, accessToken: 'access', accessTokenExpiresAt: 1 };

  it('needs a Google token and a known platform', () => {
    expect(accepts(googleSignInRequestSchema, { idToken: 'x', platform: 'web' })).toBe(true);
    expect(accepts(googleSignInRequestSchema, { idToken: '', platform: 'web' })).toBe(false);
    expect(accepts(googleSignInRequestSchema, { idToken: 'x', platform: 'tv' })).toBe(false);
  });

  it('gives the refresh token to native only', () => {
    const refreshToken = 'refresh';
    expect(accepts(sessionResponseSchema, { platform: 'web', ...session })).toBe(true);
    expect(accepts(sessionResponseSchema, { platform: 'web', ...session, refreshToken })).toBe(
      false,
    );
    expect(accepts(sessionResponseSchema, { platform: 'native', ...session, refreshToken })).toBe(
      true,
    );
    expect(accepts(sessionResponseSchema, { platform: 'native', ...session })).toBe(false);
    expect(accepts(refreshRequestSchema, { platform: 'native' })).toBe(false);
  });

  it('reads a role it does not know as the least powerful one', () => {
    expect(userSchema.parse({ ...user, role: 'admin' }).role).toBe('admin');
    expect(userSchema.parse({ ...user, role: 'editor' }).role).toBe('user');
  });

  it('still signs in on web when the API adds a field', () => {
    const newer = { platform: 'web', ...session, plan: 'free' };
    expect(sessionResponseSchema.parse(newer)).toEqual({ platform: 'web', ...session });
  });

  it('only accepts https pictures', () => {
    for (const pictureUrl of ['http://a.com/p.png', 'javascript:alert(1)']) {
      expect(accepts(userSchema, { ...user, pictureUrl })).toBe(false);
    }
  });
});

describe('https URLs', () => {
  it.each([
    ['https://a.com', true],
    ['https://a.com:8443/p/@user?x=1&y=a@b.com#top', true],
    ['https://good.com@evil.com', false],
    ['https://user:pass@evil.com', false],
    ['https://good.com\\@evil.com', false],
    ['https://good.com/\\evil.com', false],
    ['https:evil.com', false],
  ])('%j: %s', (url, valid) => {
    expect(accepts(httpsUrlSchema, url)).toBe(valid);
  });

  it('returns the URL that a browser would open', () => {
    expect(httpsUrlSchema.parse(' https://go\tod.com ')).toBe('https://good.com');
  });
});

describe('errors', () => {
  it('keeps the details of a known error', () => {
    const body = {
      error: {
        code: 'validation_failed',
        message: 'Bad input',
        requestId: 'r1',
        issues: [{ path: 'range', message: 'Invalid option' }],
      },
    };
    expect(errorResponseSchema.parse(body)).toEqual(body);
  });

  it('reads a code it does not know as internal', () => {
    const body = { error: { code: 'teapot', message: 'New in v2' } };
    expect(errorResponseSchema.parse(body).error.code).toBe('internal');
  });
});

describe('socket', () => {
  const frame = (message: unknown) => JSON.stringify(message);

  it.each([
    { type: 'subscribe', symbols: ['AAPL', 'MSFT'] },
    { type: 'unsubscribe', symbols: ['AAPL'] },
    { type: 'ping', time: 1 },
  ])('API reads $type', (message) => {
    expect(parseClientMessage(frame(message))).toEqual(message);
  });

  it.each([
    { type: 'snapshot', quotes: [quote] },
    { type: 'tick', ticks: [{ symbol: 'AAPL', price: 189.3, volume: 1_200_100, time: 2 }] },
    { type: 'pong', time: 1 },
    { type: 'error', code: 'unknown_symbol', message: 'No such stock', symbols: ['NOPE'] },
    { type: 'layout.updated', slug: 'home', version: 8 },
    { type: 'i18n.updated', locale: 'ar', version: 3 },
  ])('app reads $type', (message) => {
    expect(parseServerMessage(frame(message))).toEqual(message);
  });

  it.each([
    ['broken JSON', '{"type":'],
    ['an unknown type', frame({ type: 'market.closed' })],
    ['a message without a type', frame({ symbols: ['AAPL'] })],
    ['plain null', 'null'],
  ])('both sides return null for %s', (_case, raw) => {
    expect(parseClientMessage(raw)).toBeNull();
    expect(parseServerMessage(raw)).toBeNull();
  });

  it('keeps the good items of a batch that contains a bad one', () => {
    const tick = { symbol: 'AAPL', price: 189.3, volume: 1_200_100, time: 2 };
    const ticks = [tick, { ...tick, price: -1 }, null];
    expect(parseServerMessage(frame({ type: 'tick', ticks }))).toEqual({
      type: 'tick',
      ticks: [tick],
    });
  });

  it('reads an error code it does not know as internal', () => {
    const error = { type: 'error', code: 'slow_down', message: 'New in v2' };
    expect(parseServerMessage(frame(error))).toEqual({ ...error, code: 'internal' });
  });

  it('limits how much one message can subscribe to', () => {
    const subscribe = (symbols: string[]) =>
      parseClientMessage(frame({ type: 'subscribe', symbols }));
    expect(subscribe([])).toBeNull();
    expect(subscribe(Array.from({ length: 100 }, () => 'AAPL'))).not.toBeNull();
    expect(subscribe(Array.from({ length: 101 }, () => 'AAPL'))).toBeNull();
  });
});
