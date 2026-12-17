import assert from 'node:assert/strict';
import { parseServerMessage, stockDetailResponseSchema } from '@mini/contracts';
import { WebSocket } from 'ws';

const base = new URL(process.argv[2] ?? '');
async function get(path: string) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200, path);
  return response.json();
}

assert.deepEqual(await get('/health'), { status: 'ok' });
const { stock, quote } = stockDetailResponseSchema.parse(await get('/stocks/AAPL'));
assert.equal(stock.symbol, 'AAPL');
assert.equal(quote.symbol, 'AAPL');

const url = new URL('/ws', base);
url.protocol = base.protocol === 'https:' ? 'wss:' : 'ws:';
const socket = new WebSocket(url);
const timer = setTimeout(() => socket.terminate(), 15000);
try {
  await new Promise<void>((resolve, reject) => {
    let snapshot = false;
    socket.on('error', reject);
    socket.on('close', () => reject(new Error('Socket closed before live tick')));
    socket.on('open', () => socket.send(JSON.stringify({ type: 'subscribe', symbols: ['AAPL'] })));
    socket.on('message', (frame) => {
      const message = parseServerMessage(String(frame));
      if (message?.type === 'snapshot') snapshot = message.quotes.some((q) => q.symbol === 'AAPL');
      if (snapshot && message?.type === 'tick' && message.ticks.some((t) => t.symbol === 'AAPL'))
        resolve();
    });
  });
} finally {
  clearTimeout(timer);
  socket.terminate();
}
console.log('Health, AAPL detail, snapshot and live tick passed');
