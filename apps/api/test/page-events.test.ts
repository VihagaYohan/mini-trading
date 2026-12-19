import type { AddressInfo } from 'node:net';
import { pageEtag as etagOf, parseServerMessage, type ServerMessage } from '@mini/contracts';
import Fastify, { type FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebSocket } from 'ws';
import { registerErrorHandling } from '../src/adapters/in/http/errors';
import { registerPageRoutes } from '../src/adapters/in/http/pages.routes';
import { registerQuotesSocket } from '../src/adapters/in/ws/quotes.socket';
import { InProcessPageEvents } from '../src/adapters/out/in-process-page-events';
import { systemClock } from '../src/adapters/out/system-clock';
import { Pages } from '../src/application/pages';
import type { CmsPageRecord, PageStore } from '../src/application/ports/pages';
import type { AdminSessionVerifier } from '../src/application/ports/watchlist';
import { StreamQuotes } from '../src/application/stream-quotes';
import { FakeFeed } from './fakes';

const pageEtag = (version: number) => etagOf({ version, schemaVersion: 1 });

const content = {
  schemaVersion: 1,
  slug: 'home',
  kind: 'home' as const,
  title: { en: 'Home', ar: 'الرئيسية' },
  sections: [],
};

function recordOf(version: number | null): CmsPageRecord {
  return {
    summary: {
      id: 'page-1',
      slug: 'home',
      kind: 'home',
      title: content.title,
      draftUpdatedAt: 1,
      publishedVersion: version,
    },
    draft: content,
    published: version === null ? null : { ...content, version, publishedAt: 1 },
    versions: [],
  };
}

/** Only what these tests call. The rest fails loudly if a test reaches it. */
function storeOf(record: CmsPageRecord): PageStore {
  const unused = () => Promise.reject(new Error('Not used by this test'));
  return {
    list: unused,
    listDrafts: unused,
    listActivity: unused,
    create: unused,
    saveDraft: unused,
    versions: unused,
    get: async () => record,
    publish: async () => record,
    rollback: async () => record,
  };
}

describe('Pages', () => {
  it('announces the live version after a publish and after a rollback', async () => {
    const events = { published: vi.fn() };
    const pages = new Pages(storeOf(recordOf(3)), events);

    await pages.publish('home', undefined, 'admin', 1);
    await pages.rollback('home', 1, 'admin', 2);

    expect(events.published.mock.calls).toEqual([
      [{ slug: 'home', version: 3 }],
      [{ slug: 'home', version: 3 }],
    ]);
  });

  it('announces nothing when the store fails', async () => {
    const events = { published: vi.fn() };
    const store = { ...storeOf(recordOf(3)), publish: () => Promise.reject(new Error('conflict')) };

    await expect(new Pages(store, events).publish('home', undefined, 'admin', 1)).rejects.toThrow();
    expect(events.published).not.toHaveBeenCalled();
  });
});

describe('InProcessPageEvents', () => {
  it('keeps telling the other listeners when one throws', () => {
    const onError = vi.fn();
    const events = new InProcessPageEvents(onError);
    const healthy = vi.fn();
    events.subscribe(() => {
      throw new Error('closed socket');
    });
    const stop = events.subscribe(healthy);

    events.published({ slug: 'home', version: 2 });
    stop();
    events.published({ slug: 'home', version: 3 });

    expect(healthy).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(2);
  });
});

let app: FastifyInstance | undefined;
afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe('GET /pages/:slug', () => {
  const sessions = {} as AdminSessionVerifier;
  const serve = async (record: CmsPageRecord) => {
    app = Fastify();
    registerErrorHandling(app);
    registerPageRoutes(app, new Pages(storeOf(record)), sessions, [], systemClock);
    await app.ready();
    return app;
  };

  it('tags the page with its version and asks clients to revalidate', async () => {
    const response = await (await serve(recordOf(4))).inject({ url: '/pages/home' });

    expect(response.statusCode).toBe(200);
    expect(response.headers.etag).toBe(pageEtag(4));
    expect(response.headers['cache-control']).toBe('no-cache');
  });

  it('answers an unchanged page with an empty 304', async () => {
    const server = await serve(recordOf(4));
    for (const tag of [pageEtag(4), `W/${pageEtag(4)}`, `"other", ${pageEtag(4)}`, '*']) {
      const response = await server.inject({
        url: '/pages/home',
        headers: { 'if-none-match': tag },
      });
      expect(response.statusCode, tag).toBe(304);
      expect(response.body).toBe('');
    }
  });

  it('sends the new version when the app holds an older one', async () => {
    const response = await (
      await serve(recordOf(5))
    ).inject({ url: '/pages/home', headers: { 'if-none-match': pageEtag(4) } });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ slug: 'home', version: 5 });
  });

  it('still answers 404 for a page that was never published', async () => {
    const response = await (await serve(recordOf(null))).inject({ url: '/pages/home' });
    expect(response.statusCode).toBe(404);
  });
});

describe('/ws layout.updated', () => {
  it('tells every open socket, and stops for sockets that closed', async () => {
    const events = new InProcessPageEvents();
    app = Fastify();
    await registerQuotesSocket(app, new StreamQuotes(new FakeFeed('AAPL')), 10, events);
    await app.listen({ host: '127.0.0.1', port: 0 });
    const { port } = app.server.address() as AddressInfo;

    const open = async () => {
      const socket = new WebSocket(`ws://127.0.0.1:${port}/ws`);
      const received: ServerMessage[] = [];
      socket.on('message', (frame) => {
        const message = parseServerMessage(String(frame));
        if (message) received.push(message);
      });
      await new Promise((resolve) => socket.on('open', resolve));
      return { socket, received };
    };
    const first = await open();
    const second = await open();
    second.socket.close();
    await vi.waitFor(() => expect(app!.websocketServer.clients.size).toBe(1));

    events.published({ slug: 'home', version: 7 });

    await vi.waitFor(() =>
      expect(first.received).toContainEqual({ type: 'layout.updated', slug: 'home', version: 7 }),
    );
    expect(second.received).toEqual([]);
    first.socket.close();
  });
});
