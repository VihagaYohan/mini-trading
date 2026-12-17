import type { AddressInfo } from 'node:net';
import { type ServerMessage, parseServerMessage } from '@mini/contracts';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { SEED_STOCKS } from '../src/adapters/out/seed-stocks';
import { systemClock } from '../src/adapters/out/system-clock';
import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';

let app: FastifyInstance;

beforeEach(async () => {
  app = await buildApp(loadConfig({ LOG_LEVEL: 'silent', TICK_INTERVAL_MS: '50' }), systemClock);
  await app.listen({ host: '127.0.0.1', port: 0 });
});
afterEach(() => app.close());

/** A real client. `next` waits for a message of one type and skips the others. */
async function connect() {
  const { port } = app.server.address() as AddressInfo;
  const socket = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  const messages: ServerMessage[] = [];
  let wake = () => {};
  socket.on('message', (frame) => {
    const message = parseServerMessage(String(frame));
    if (!message) throw new Error(`Not in the contract: ${String(frame)}`);
    messages.push(message);
    wake();
  });
  const closed = new Promise<number>((resolve) => socket.on('close', resolve));
  await new Promise((resolve, reject) => socket.on('open', resolve).on('error', reject));

  const next = async <T extends ServerMessage['type']>(type: T) => {
    for (;;) {
      const message = messages.shift();
      if (message?.type === type) return message as Extract<ServerMessage, { type: T }>;
      if (!message) await new Promise<void>((resolve) => (wake = resolve));
    }
  };
  const send = (message: unknown) =>
    socket.send(typeof message === 'string' ? message : JSON.stringify(message));
  return { socket, messages, next, send, closed };
}

describe('/ws', () => {
  it('sends a snapshot, then ticks for the subscribed symbols only', async () => {
    const { next, send } = await connect();
    send({ type: 'subscribe', symbols: ['AAPL', 'TSLA'] });
    const { quotes } = await next('snapshot');
    expect(quotes.map(({ symbol }) => symbol)).toEqual(['AAPL', 'TSLA']);
    for (let count = 0; count < 5; count++) {
      for (const { symbol, time } of (await next('tick')).ticks) {
        expect(['AAPL', 'TSLA']).toContain(symbol);
        expect(time).toBeGreaterThanOrEqual(quotes[0]?.time ?? Infinity);
      }
    }
  });

  it('names unknown symbols and still serves the others', async () => {
    const { next, send } = await connect();
    send({ type: 'subscribe', symbols: ['AAPL', 'NOPE'] });
    expect((await next('snapshot')).quotes).toHaveLength(1);
    expect(await next('error')).toMatchObject({ code: 'unknown_symbol', symbols: ['NOPE'] });
  });

  it('stops sending after unsubscribe', async () => {
    const { messages, next, send } = await connect();
    send({ type: 'subscribe', symbols: ['TSLA'] });
    await next('tick');
    send({ type: 'unsubscribe', symbols: ['TSLA'] });
    send({ type: 'ping', time: 7 });
    expect(await next('pong')).toEqual({ type: 'pong', time: 7 });
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(messages).toEqual([]);
  });

  it.each(['{broken', { type: 'buy' }, { type: 'subscribe', symbols: [] }])(
    'answers %j with an error and stays open',
    async (message) => {
      const { next, send } = await connect();
      send(message);
      expect(await next('error')).toMatchObject({ code: 'invalid_message' });
      send({ type: 'ping', time: 1 });
      await next('pong');
    },
  );

  it('keeps clients apart', async () => {
    const [first, second] = await Promise.all([connect(), connect()]);
    first.send({ type: 'subscribe', symbols: ['AAPL'] });
    second.send({ type: 'subscribe', symbols: ['TSLA'] });
    const symbolsOf = async (client: typeof first) =>
      (await client.next('tick')).ticks.map(({ symbol }) => symbol);
    expect(await symbolsOf(first)).toEqual(['AAPL']);
    expect(await symbolsOf(second)).toEqual(['TSLA']);
  });

  it('closes a client that sends too much', async () => {
    const { send, closed } = await connect();
    send('x'.repeat(17 * 1024));
    expect(await closed).toBe(1009);
  });

  it('refuses sockets above the limit, and accepts again when one leaves', async () => {
    await app.close();
    const config = loadConfig({ LOG_LEVEL: 'silent', MAX_SOCKETS: '2' });
    app = await buildApp(config, systemClock);
    await app.listen({ host: '127.0.0.1', port: 0 });
    const [first] = [await connect(), await connect()];
    expect(await (await connect()).closed).toBe(1013);
    expect((await app.inject('/health')).statusCode).toBe(200);
    first.socket.close();
    await first.closed;
    const { next, send } = await connect();
    send({ type: 'ping', time: 1 });
    await next('pong');
  });

  it('disconnects a client that does not read, and keeps serving the others', async () => {
    const slow = await connect();
    const other = await connect();
    slow.socket.pause();
    // Every answer stays unread. The limit is 1 MB, on top of what the system buffers.
    const ping = JSON.stringify({ type: 'subscribe', symbols: SEED_STOCKS.map((s) => s.symbol) });
    const { clients } = app.websocketServer;
    for (let round = 0; round < 400 && clients.size === 2; round++) {
      for (let count = 0; count < 50; count++) slow.socket.send(ping);
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    expect(clients.size).toBe(1);
    other.send({ type: 'ping', time: 1 });
    await other.next('pong');
    slow.socket.terminate();
  }, 20_000);

  it('says goodbye to open clients on shutdown, without waiting long', async () => {
    const { send, closed } = await connect();
    send({ type: 'subscribe', symbols: ['AAPL'] });
    const started = Date.now();
    await app.close();
    expect(await closed).toBe(1001);
    expect(Date.now() - started).toBeLessThan(1_500);
  });

  it('does not wait forever for a client that never answers', async () => {
    const { socket } = await connect();
    socket.pause();
    const started = Date.now();
    await app.close();
    expect(Date.now() - started).toBeLessThan(4_000);
    socket.terminate();
  }, 10_000);
});
