import { QueryClient } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { createMarketClient, marketQueries } from '../src/market';
import { formatPrice } from '../src/i18n';

function reply(data: unknown, status = 200) {
  return { status, text: async () => JSON.stringify(data) };
}
const stock = { symbol: 'BRK.B', name: 'Berkshire', exchange: 'NYSE', logoUrl: null };
const quote = {
  symbol: stock.symbol,
  time: 1,
  price: 2,
  high: 3,
  low: 1,
  previousClose: 2,
  open: 2,
  volume: 4,
};

it('loads each REST resource under its own key and passes cancellation through', async () => {
  const get = vi
    .fn()
    .mockResolvedValueOnce(reply({ items: [{ stock, quote, sparkline: [] }] }))
    .mockResolvedValueOnce(reply({ stock, quote }))
    .mockResolvedValueOnce(reply({ symbol: stock.symbol, range: '1D', candles: [] }));
  const q = marketQueries(createMarketClient(get));
  const cache = new QueryClient();
  const list = await cache.fetchQuery(q.list());
  expect(formatPrice(list.items[0]!.quote.price)).toBe('$2.00');
  expect(await cache.fetchQuery(q.detail(stock.symbol))).toEqual({ stock, quote });
  const input = { symbol: stock.symbol, range: '1D' } as const;
  await cache.fetchQuery(q.history(input));
  expect(cache.getQueryData(q.history({ ...input, range: '1W' }).queryKey)).toBeUndefined();
  expect(get.mock.calls.map(([path]) => path)).toEqual([
    '/stocks',
    '/stocks/BRK.B',
    '/stocks/BRK.B/candles?range=1D',
  ]);
  expect(get.mock.calls[0]?.[1]).toMatchObject({ aborted: false });
  cache.clear();
});

it('rejects unsafe inputs, malformed successes and mismatched history', async () => {
  const get = vi
    .fn()
    .mockResolvedValueOnce(reply({ items: [{}] }))
    .mockResolvedValueOnce(reply({ symbol: 'A', range: '1W', candles: [] }));
  const client = createMarketClient(get);
  await expect(client.detail('../')).rejects.toThrow();
  expect(get).not.toHaveBeenCalled();
  await expect(client.list()).rejects.toMatchObject({ kind: 'invalid_response' });
  await expect(client.history({ symbol: 'A', range: '1Y' })).rejects.toMatchObject({
    kind: 'invalid_response',
  });
});

it('retries transient failures twice and preserves structured terminal errors', async () => {
  const get = vi
    .fn()
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce({ status: 502, text: async () => '<html>' })
    .mockResolvedValueOnce(
      reply({ error: { code: 'not_found', message: 'Missing', requestId: 'id' } }, 404),
    );
  const options = marketQueries(createMarketClient(get)).list();
  const cache = new QueryClient();
  await expect(cache.fetchQuery({ ...options, retryDelay: 0 })).rejects.toMatchObject({
    status: 404,
    detail: { code: 'not_found', requestId: 'id' },
  });
  expect(get).toHaveBeenCalledTimes(3);
  get.mockResolvedValue(reply({}, 400));
  await expect(cache.fetchQuery({ ...options, retryDelay: 0 })).rejects.toMatchObject({
    status: 400,
  });
  expect(get).toHaveBeenCalledTimes(4);
  get.mockRejectedValue(new Error());
  await expect(cache.fetchQuery({ ...options, retryDelay: 0 })).rejects.toMatchObject({
    kind: 'network',
  });
  expect(get).toHaveBeenCalledTimes(7);
  cache.clear();
});

it('rejects cross-symbol prices in a valid list envelope', async () => {
  const client = createMarketClient(async () =>
    reply({ items: [{ stock, quote: { ...quote, symbol: 'B' }, sparkline: [] }] }),
  );
  await expect(client.list()).rejects.toMatchObject({ kind: 'invalid_response' });
});

it('serves a chart from the cache, and refreshes it while it is open', () => {
  const q = marketQueries(createMarketClient(vi.fn()));
  const optionsFor = (range: '1D' | '5Y') => q.history({ symbol: 'A', range });
  expect(optionsFor('1D')).toMatchObject({ staleTime: 60_000, refetchInterval: 60_000 });
  expect(optionsFor('5Y')).toMatchObject({ staleTime: 3_600_000, refetchInterval: 3_600_000 });
});
