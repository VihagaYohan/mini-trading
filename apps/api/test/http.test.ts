import {
  errorResponseSchema,
  historyResponseSchema,
  stockDetailResponseSchema,
  stockListResponseSchema,
} from '@mini/contracts';
import { DrizzleQueryError } from 'drizzle-orm';
import Fastify, { type FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { registerErrorHandling } from '../src/adapters/in/http/errors';
import { registerStockRoutes } from '../src/adapters/in/http/stocks.routes';
import { UnavailableError } from '../src/application/errors';
import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';

const NOW = Date.UTC(2026, 11, 18, 13, 37);
let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp(loadConfig({ LOG_LEVEL: 'silent' }), { now: () => NOW });
});
afterAll(() => app.close());

/** The routes with use cases that misbehave. */
const brokenApp = (
  execute: () => Promise<unknown>,
  logger?: { level: string; stream: { write(line: string): void } },
) => {
  const broken = logger ? Fastify({ logger }) : Fastify();
  const useCase = { execute } as never;
  registerErrorHandling(broken);
  registerStockRoutes(broken, { listStocks: useCase, getStock: useCase, getCandles: useCase });
  return broken;
};

describe('stocks', () => {
  it('lists every stock with a quote and a sparkline that ends at the price', async () => {
    const response = await app.inject('/stocks');
    expect(response.statusCode).toBe(200);
    const { items } = stockListResponseSchema.parse(response.json());
    expect(items).toHaveLength(20);
    for (const { quote, sparkline } of items) {
      expect(sparkline.length).toBeGreaterThanOrEqual(48);
      expect(sparkline.at(-1)).toBe(quote.price);
    }
  });

  it('returns one stock', async () => {
    const response = await app.inject('/stocks/AAPL');
    const { stock, quote } = stockDetailResponseSchema.parse(response.json());
    expect(stock).toEqual({
      symbol: 'AAPL',
      name: 'Apple Inc.',
      exchange: 'NASDAQ',
      logoUrl: null,
    });
    expect(quote.time).toBe(NOW);
  });

  it.each(['1D', '1W', '1M', '1Y', '5Y'])('returns %s candles that end now', async (range) => {
    const response = await app.inject(`/stocks/AAPL/candles?range=${range}`);
    expect(response.statusCode).toBe(200);
    const history = historyResponseSchema.parse(response.json());
    const { quote } = stockDetailResponseSchema.parse((await app.inject('/stocks/AAPL')).json());
    expect(history).toMatchObject({ symbol: 'AAPL', range });
    expect(history.candles.at(-1)?.close).toBe(quote.price);
  });
});

describe('errors', () => {
  it.each([
    ['/stocks/NOPE', 404, 'not_found'],
    ['/stocks/NOPE/candles?range=1D', 404, 'not_found'],
    ['/stocks/aapl', 400, 'validation_failed'],
    ['/stocks/AAPL/candles', 400, 'validation_failed'],
    ['/stocks/AAPL/candles?range=3M', 400, 'validation_failed'],
    ['/stocks/%E0%A4%A', 400, 'validation_failed'],
    ['/nope?token=secret', 404, 'not_found'],
  ])('%s → %i %s', async (url, status, code) => {
    const response = await app.inject(url);
    expect(response.statusCode).toBe(status);
    expect(errorResponseSchema.parse(response.json()).error.code).toBe(code);
    expect(response.json().error.code).toBe(code);
    expect(response.body).not.toContain('secret');
  });

  it('names the wrong field, and the path wins over the query', async () => {
    const response = await app.inject('/stocks/AAPL/candles?range=3M&symbol=bad');
    const { error } = errorResponseSchema.parse(response.json());
    expect(error.issues).toEqual([{ path: 'range', message: expect.any(String) }]);
    expect(error.requestId).toBeTruthy();
  });

  it('hides the cause of an unexpected failure', async () => {
    const broken = brokenApp(() => Promise.reject(new Error('password=hunter2')));
    const response = await broken.inject('/stocks');
    expect(response.statusCode).toBe(500);
    expect(response.body).not.toContain('hunter2');
    expect(errorResponseSchema.parse(response.json()).error.code).toBe('internal');
  });

  it('keeps the parameters of a failed query out of the log', async () => {
    const lines: string[] = [];
    const stream = { write: (line: string) => void lines.push(line) };
    const cause = Object.assign(new Error('denied'), { code: '42501', table_name: 'app_user' });
    const failure = new DrizzleQueryError('insert into "app_user" values ($1)', ['a@b.org'], cause);
    const broken = brokenApp(() => Promise.reject(failure), { level: 'info', stream });
    const response = await broken.inject('/stocks');
    expect(response.statusCode).toBe(500);
    expect(lines.join()).toContain('42501');
    expect(lines.join() + response.body).not.toContain('a@b.org');
  });

  it('answers 503 when a dependency is down, so that apps try again', async () => {
    const broken = brokenApp(() => Promise.reject(new UnavailableError('Google')));
    expect((await broken.inject('/stocks')).statusCode).toBe(503);
  });

  it('never sends a response that breaks the contract', async () => {
    const broken = brokenApp(async () => [{ stock: {}, quote: {} }]);
    expect((await broken.inject('/stocks')).statusCode).toBe(500);
  });
});

describe('platform', () => {
  it('is healthy', async () => {
    expect((await app.inject('/health')).json()).toEqual({ status: 'ok' });
  });

  it('lets only the configured web origins read responses', async () => {
    const allowedFor = async (origin: string) => {
      const { headers } = await app.inject({ url: '/stocks/AAPL', headers: { origin } });
      return headers['access-control-allow-origin'];
    };
    expect(await allowedFor('http://localhost:5173')).toBe('http://localhost:5173');
    expect(await allowedFor('https://evil.example')).toBeUndefined();
  });
});

it('leaves account routes unregistered until session verification exists', async () => {
  const response = await app.inject({
    method: 'GET',
    url: '/watchlist',
    headers: { 'x-user-id': crypto.randomUUID() },
  });
  expect(response.statusCode).toBe(404);
});
