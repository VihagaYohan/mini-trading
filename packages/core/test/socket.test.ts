import { configureStore } from '@reduxjs/toolkit';
import { afterEach, expect, it, vi } from 'vitest';
import { createQuoteStream, type MarketSocket, quotesReducer, selectQuote } from '../src/market';

const a = { symbol: 'A', time: 1, price: 5, high: 5, low: 5, previousClose: 4, open: 5, volume: 1 };
const b = { ...a, symbol: 'B' };
const ticks = {
  type: 'tick',
  ticks: [
    null,
    { ...a, time: 2, price: 9 },
    { ...a, time: 3, price: 2 },
    { ...a, time: 2, price: 4 },
  ],
};
function fakeSocket() {
  const sent: unknown[] = [];
  const socket: MarketSocket = {
    onopen: null,
    onclose: null,
    onerror: null,
    onmessage: null,
    send: (frame) => sent.push(JSON.parse(frame)),
    close: vi.fn(),
  };
  return Object.assign(socket, {
    sent,
    receive: (value: unknown) => socket.onmessage?.({ data: JSON.stringify(value) }),
  });
}
function setup() {
  vi.useFakeTimers();
  const { setTimeout, clearTimeout } = globalThis as typeof globalThis & {
    setTimeout(fn: () => void, ms: number): unknown;
    clearTimeout(id: unknown): void;
  };
  const store = configureStore({ reducer: { quotes: quotesReducer } });
  const dispatch = vi.fn(store.dispatch);
  const open = vi.fn(fakeSocket);
  const onError = vi.fn();
  const onStatus = vi.fn();
  const onLayoutUpdated = vi.fn();
  const stream = createQuoteStream({
    open,
    dispatch,
    onError,
    onLayoutUpdated,
    onStatus,
    random: () => 1,
    now: Date.now,
    after(ms, fn) {
      const id = setTimeout(fn, ms);
      return () => clearTimeout(id);
    },
  });
  const latest = () => open.mock.results.at(-1)!.value as ReturnType<typeof fakeSocket>;
  stream.setSymbols(['A', 'A', 'B']);
  const socket = latest();
  socket.onopen?.();
  return {
    ...stream,
    latest,
    socket,
    open,
    onError,
    onLayoutUpdated,
    onStatus,
    dispatch,
    quote: (symbol: string) => selectQuote(store.getState(), symbol),
  };
}
afterEach(() => {
  vi.useRealTimers();
});

it('parses partial frames, batches once, retains extremes and leaves unrelated selectors stable', () => {
  const { socket, quote, dispatch, onError, stop } = setup();
  socket.onmessage?.({ data: '{' });
  socket.receive({ type: 'future' });
  socket.receive(ticks);
  socket.receive({ type: 'error', code: 'unknown_symbol', message: 'Missing' });
  expect(onError).toHaveBeenCalledOnce();
  socket.receive({ type: 'snapshot', quotes: [a, null, b] });
  const before = quote('B');
  expect(before).toEqual(b);
  socket.receive(ticks);
  socket.receive({ type: 'tick', ticks: [{ ...a, time: 4, price: 6 }] });
  vi.advanceTimersByTime(249);
  expect(dispatch).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(1);
  expect(dispatch).toHaveBeenCalledTimes(2);
  expect(quote('A')).toEqual({ ...a, time: 4, price: 6, high: 9, low: 2 });
  expect(quote('B')).toBe(before);
  stop();
});

it('diffs symbols, drops pending removals and chunks large subscriptions', () => {
  const { socket, setSymbols, quote, stop } = setup();
  socket.receive({ type: 'snapshot', quotes: [a] });
  socket.receive(ticks);
  expect(() => setSymbols(['bad'])).toThrow();
  setSymbols(['B', 'C']);
  setSymbols(['C', 'B']);
  expect(socket.sent).toEqual([
    { type: 'subscribe', symbols: ['A', 'B'] },
    { type: 'unsubscribe', symbols: ['A'] },
    { type: 'subscribe', symbols: ['C'] },
  ]);
  vi.advanceTimersByTime(250);
  expect(quote('A')).toEqual(a);
  setSymbols(Array.from({ length: 101 }, (_, i) => 'S' + i));
  expect(socket.sent.at(-1)).toEqual({ type: 'subscribe', symbols: ['S100'] });
  stop();
  expect(vi.getTimerCount()).toBe(0);
});

it('backs off across failures, ignores stale callbacks and cancels retry on stop', () => {
  const { socket, open, latest, setSymbols, stop } = setup();
  const stale = socket.onclose;
  socket.onerror?.();
  open.mockImplementationOnce(() => {
    throw Error();
  });
  setSymbols(['C']);
  vi.advanceTimersByTime(1499);
  expect(open).toHaveBeenCalledTimes(2);
  vi.advanceTimersByTime(1);
  const next = latest();
  next.onopen?.();
  stale?.();
  expect(next.sent).toEqual([{ type: 'subscribe', symbols: ['C'] }]);
  expect(next.close).not.toHaveBeenCalled();
  next.onclose?.();
  stop();
  vi.advanceTimersByTime(60000);
  expect(open).toHaveBeenCalledTimes(3);
});

it('requires matching pongs and times out stalled handshakes', () => {
  const { socket, open, latest, stop } = setup();
  vi.advanceTimersByTime(15000);
  expect(socket.sent.at(-1)).toEqual({ type: 'ping', time: Date.now() });
  socket.receive({ type: 'pong', time: Date.now() });
  vi.advanceTimersByTime(15000);
  socket.receive({ type: 'pong', time: 0 });
  vi.advanceTimersByTime(15000);
  expect(socket.close).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(15500);
  expect(open).toHaveBeenCalledTimes(2);
  expect(latest().close).toHaveBeenCalledOnce();
  stop();
});

it('detaches and cancels a scheduled flush even with a queued frame', () => {
  const { socket, dispatch, stop } = setup();
  socket.receive({ type: 'snapshot', quotes: [a] });
  socket.receive(ticks);
  const stale = socket.onmessage;
  stop();
  stale?.({ data: JSON.stringify({ type: 'snapshot', quotes: [b] }) });
  vi.advanceTimersByTime(30000);
  expect(dispatch).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

it('only discards ticks covered by the replacement snapshot', () => {
  const { socket, quote, stop } = setup();
  socket.receive({ type: 'snapshot', quotes: [a] });
  socket.receive(ticks);
  socket.receive({ type: 'snapshot', quotes: [{ ...a, time: 2 }] });
  vi.advanceTimersByTime(250);
  expect(quote('A')).toEqual({ ...a, time: 3, price: 2, low: 2 });
  stop();
});

it('caps reconnect delay and resets it after a successful heartbeat', () => {
  const { socket, open, latest, stop } = setup();
  socket.onclose?.();
  for (const delay of [500, 1000, 2000, 4000, 8000, 16000, 30000, 30000]) {
    const previous = latest();
    vi.advanceTimersByTime(delay - 1);
    expect(latest()).toBe(previous);
    vi.advanceTimersByTime(1);
    expect(latest()).not.toBe(previous);
    latest().onopen?.();
    if (open.mock.calls.length < 9) latest().onclose?.();
  }
  vi.advanceTimersByTime(15000);
  latest().receive({ type: 'pong', time: Date.now() });
  latest().onclose?.();
  vi.advanceTimersByTime(500);
  expect(open).toHaveBeenCalledTimes(10);
  stop();
});

it('reports its status once per change', () => {
  const { socket, latest, onStatus, setSymbols, stop } = setup();
  setSymbols(['A']);
  socket.onclose?.();
  vi.advanceTimersByTime(500);
  latest().onclose?.();
  vi.advanceTimersByTime(1000);
  latest().onopen?.();
  stop();
  stop();
  const statuses = onStatus.mock.calls.map(([status]) => status);
  expect(statuses).toEqual(['connecting', 'live', 'reconnecting', 'live', 'idle']);
});

it('reconnects at once when woken, and starts backing off from the beginning', () => {
  const { socket, open, latest, wake, stop } = setup();
  socket.onclose?.();
  for (const delay of [500, 1000, 2000, 4000]) {
    vi.advanceTimersByTime(delay);
    latest().onclose?.();
  }
  expect(open).toHaveBeenCalledTimes(5);
  wake();
  wake();
  expect(open).toHaveBeenCalledTimes(6);
  latest().onclose?.();
  vi.advanceTimersByTime(500);
  expect(open).toHaveBeenCalledTimes(7);
  stop();
  wake();
  vi.advanceTimersByTime(60000);
  expect(open).toHaveBeenCalledTimes(7);
});

it('does not wait for a handshake that hangs when woken', () => {
  const { socket, open, latest, wake, stop } = setup();
  socket.onclose?.();
  vi.advanceTimersByTime(500);
  expect(open).toHaveBeenCalledTimes(2);
  wake();
  vi.advanceTimersByTime(3000);
  wake();
  vi.advanceTimersByTime(2000);
  expect(latest().close).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(500);
  expect(open).toHaveBeenCalledTimes(3);
  stop();
});

it('checks an open socket when woken, and keeps it when it answers', () => {
  const { socket, open, wake, stop } = setup();
  wake();
  wake();
  expect(socket.sent.filter((m) => (m as { type: string }).type === 'ping')).toHaveLength(1);
  socket.receive({ type: 'pong', time: Date.now() });
  vi.advanceTimersByTime(5000);
  expect(socket.close).not.toHaveBeenCalled();
  socket.receive({ type: 'pong', time: Date.now() });
  wake();
  vi.advanceTimersByTime(4999);
  expect(socket.close).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(socket.close).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(500);
  expect(open).toHaveBeenCalledTimes(2);
  stop();
});

it('starts the new day with its snapshot and drops ticks of the day before', () => {
  const { socket, quote, stop } = setup();
  socket.receive({ type: 'snapshot', quotes: [a] });
  socket.receive(ticks);
  const tomorrow = { ...a, time: 10, price: 3, previousClose: 2, open: 3, high: 3, low: 3 };
  socket.receive({ type: 'snapshot', quotes: [tomorrow] });
  vi.advanceTimersByTime(250);
  expect(quote('A')).toEqual(tomorrow);
  stop();
});

it('waits for a new snapshot when a symbol is removed and added again', () => {
  const { socket, quote, setSymbols, stop } = setup();
  socket.receive({ type: 'snapshot', quotes: [a] });
  setSymbols(['B']);
  setSymbols(['A', 'B']);
  socket.receive(ticks);
  vi.advanceTimersByTime(250);
  expect(quote('A')).toEqual(a);
  socket.receive({ type: 'snapshot', quotes: [{ ...a, time: 4, price: 6, high: 9, low: 2 }] });
  expect(quote('A')).toMatchObject({ price: 6, high: 9, low: 2 });
  stop();
});

it('recovers when sending fails, and subscribes to everything again', () => {
  const { socket, latest, setSymbols, stop } = setup();
  socket.send = () => {
    throw Error('Socket is closing');
  };
  setSymbols(['B', 'C']);
  expect(socket.close).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(500);
  latest().onopen?.();
  expect(latest().sent).toEqual([{ type: 'subscribe', symbols: ['B', 'C'] }]);
  stop();
});

it('spreads retries over half of the delay', () => {
  vi.useFakeTimers();
  const delays: number[] = [];
  for (const random of [0, 0.5, 1]) {
    const stream = createQuoteStream({
      open: () => {
        throw Error('Offline');
      },
      now: Date.now,
      after: (ms) => {
        delays.push(ms);
        return () => {};
      },
      dispatch: vi.fn(),
      random: () => random,
    });
    stream.setSymbols(['A']);
    stream.stop();
  }
  expect(delays).toEqual([250, 375, 500]);
});

it('passes CMS publishes on, and stays open for them while a page listens', () => {
  const { socket, onLayoutUpdated, setSymbols, setListening, onStatus, stop } = setup();
  socket.receive({ type: 'layout.updated', slug: 'home', version: 4 });
  expect(onLayoutUpdated).toHaveBeenCalledWith({ slug: 'home', version: 4 });

  setListening(true);
  setSymbols([]);
  expect(socket.close).not.toHaveBeenCalled();
  expect(socket.sent.at(-1)).toEqual({ type: 'unsubscribe', symbols: ['A', 'B'] });
  expect(onStatus).not.toHaveBeenLastCalledWith('idle');

  setListening(false);
  expect(socket.close).toHaveBeenCalled();
  expect(onStatus).toHaveBeenLastCalledWith('idle');
  stop();
  expect(vi.getTimerCount()).toBe(0);
});

it('opens a socket for a listening page that shows no stocks', () => {
  const { open, setSymbols, setListening, stop } = setup();
  setSymbols([]);
  const opened = open.mock.calls.length;
  setListening(true);
  expect(open).toHaveBeenCalledTimes(opened + 1);
  stop();
});
