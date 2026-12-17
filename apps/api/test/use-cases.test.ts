import { describe, expect, it, vi } from 'vitest';
import { StockNotFoundError } from '../src/application/errors';
import { GetCandles } from '../src/application/get-candles';
import { GetStock } from '../src/application/get-stock';
import { ListStocks } from '../src/application/list-stocks';
import type { CandleHistory } from '../src/application/ports/candle-history';
import { StreamQuotes } from '../src/application/stream-quotes';
import { DAY, HOUR, MINUTE } from '../src/domain/time';
import { FakeFeed, catalogOf, quoteOf } from './fakes';

const NOW = 3_000 * DAY;
const clock = { now: () => NOW };
const candle = { time: 0, open: 1, high: 3, low: 1, close: 2, volume: 5 };
const fakeHistory = () => ({
  candles: vi.fn<CandleHistory['candles']>(async () => [candle, { ...candle, close: 3 }]),
});

describe('ListStocks', () => {
  it('joins the stock, its quote and the last 24 hours', async () => {
    const history = fakeHistory();
    const listStocks = new ListStocks(catalogOf('AAPL'), new FakeFeed('AAPL'), history, clock);
    const [entry] = await listStocks.execute();
    expect(entry?.stock.symbol).toBe('AAPL');
    expect(entry?.quote).toEqual(quoteOf('AAPL'));
    expect(entry?.sparkline).toEqual([2, 3]);
    expect(history.candles).toHaveBeenCalledWith({
      symbol: 'AAPL',
      from: NOW - 24 * HOUR,
      to: NOW,
      interval: 30 * MINUTE,
    });
  });

  it('leaves out a stock without a price', async () => {
    const feed = new FakeFeed('MSFT');
    const listStocks = new ListStocks(catalogOf('AAPL', 'MSFT'), feed, fakeHistory(), clock);
    expect((await listStocks.execute()).map(({ stock }) => stock.symbol)).toEqual(['MSFT']);
  });
});

describe('GetStock', () => {
  it('finds a stock, or says that it does not exist', async () => {
    const getStock = new GetStock(catalogOf('AAPL', 'MSFT'), new FakeFeed('AAPL'));
    expect((await getStock.execute('AAPL')).quote.price).toBe(100);
    await expect(getStock.execute('NOPE')).rejects.toThrow(StockNotFoundError);
    await expect(getStock.execute('MSFT')).rejects.toThrow(StockNotFoundError);
  });
});

describe('GetCandles', () => {
  it.each([
    ['1D', DAY, 5 * MINUTE],
    ['1W', 7 * DAY, HOUR],
    ['1M', 30 * DAY, 4 * HOUR],
    ['1Y', 365 * DAY, DAY],
    ['5Y', 1_825 * DAY, 7 * DAY],
  ] as const)('%s asks for the right period and candle', async (range, span, interval) => {
    const history = fakeHistory();
    await new GetCandles(catalogOf('AAPL'), history, clock).execute('AAPL', range);
    const query = { symbol: 'AAPL', from: NOW - span, to: NOW, interval };
    expect(history.candles).toHaveBeenCalledWith(query);
  });

  it('does not ask for the history of an unknown stock', async () => {
    const history = fakeHistory();
    const getCandles = new GetCandles(catalogOf('AAPL'), history, clock);
    await expect(getCandles.execute('NOPE', '1D')).rejects.toThrow(StockNotFoundError);
    expect(history.candles).not.toHaveBeenCalled();
  });
});

describe('StreamQuotes', () => {
  const tickOf = (symbol: string) => ({ symbol, price: 1, volume: 1, time: 1 });
  const setup = () => {
    const feed = new FakeFeed('AAPL', 'MSFT', 'TSLA');
    const listener = { onSnapshot: vi.fn(), onTicks: vi.fn() };
    const stream = new StreamQuotes(feed).open(listener);
    const tick = (...symbols: string[]) =>
      feed.listeners.forEach(({ onTicks }) => onTicks(symbols.map(tickOf)));
    const newDay = () => feed.listeners.forEach(({ onNewDay }) => onNewDay());
    return { feed, listener, stream, tick, newDay };
  };

  it('sends a snapshot first, then only the ticks asked for', () => {
    const { listener, stream, tick } = setup();
    expect(stream.subscribe(['AAPL', 'AAPL', 'NOPE'])).toEqual({ unknown: ['NOPE'] });
    expect(listener.onSnapshot.mock.calls).toEqual([[[quoteOf('AAPL')]]]);
    tick('AAPL', 'MSFT');
    tick('MSFT');
    expect(listener.onTicks.mock.calls).toEqual([[[tickOf('AAPL')]]]);
  });

  it('sends nothing when no symbol is known', () => {
    const { listener, stream } = setup();
    expect(stream.subscribe(['NOPE'])).toEqual({ unknown: ['NOPE'] });
    expect(listener.onSnapshot).not.toHaveBeenCalled();
  });

  it('sends a new snapshot of everything when the day changes', () => {
    const { listener, stream, newDay } = setup();
    newDay();
    expect(listener.onSnapshot).not.toHaveBeenCalled();
    stream.subscribe(['AAPL']);
    stream.subscribe(['TSLA']);
    newDay();
    expect(listener.onSnapshot).toHaveBeenLastCalledWith([quoteOf('AAPL'), quoteOf('TSLA')]);
  });

  it('stops after unsubscribing and after closing', () => {
    const { feed, listener, stream, tick } = setup();
    stream.subscribe(['AAPL', 'MSFT']);
    stream.unsubscribe(['AAPL']);
    tick('AAPL');
    expect(listener.onTicks).not.toHaveBeenCalled();
    stream.close();
    expect(feed.listeners.size).toBe(0);
  });
});
