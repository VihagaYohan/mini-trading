import { type AddressInfo, type Socket, createServer } from 'node:net';
import { expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { loadConfig } from '../src/config';

it('gives up on a database that accepts connections but never answers', async () => {
  const sockets = new Set<Socket>();
  const silent = createServer((socket) => void sockets.add(socket.on('error', () => {})));
  await new Promise<void>((resolve) => silent.listen(0, '127.0.0.1', resolve));
  const { port } = silent.address() as AddressInfo;
  const app = await buildApp(
    loadConfig({
      LOG_LEVEL: 'silent',
      DATABASE_URL: `postgres://mini:test@127.0.0.1:${port}/mini`,
      GOOGLE_CLIENT_IDS: 'test.apps.googleusercontent.com',
    }),
    { now: Date.now },
  );
  try {
    const headers = { authorization: 'Bearer anything' };
    const started = Date.now();
    const response = await app.inject({ url: '/watchlist', headers });
    expect(response.statusCode).toBe(500);
    expect(Date.now() - started).toBeLessThan(8_000);

    // A request that still waits must not keep the server from stopping.
    const waiting = app.inject({ url: '/watchlist', headers });
    await new Promise((resolve) => setTimeout(resolve, 100));
    const closing = Date.now();
    await app.close();
    await waiting.catch(() => {});
    expect(Date.now() - closing).toBeLessThan(6_000);
  } finally {
    for (const socket of sockets) socket.destroy();
    silent.close();
  }
}, 25_000);
