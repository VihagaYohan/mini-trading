import { pageEtag } from '@mini/contracts';
import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/http';
import {
  createPageClient,
  createPageSync,
  isUnreachable,
  type PageAbortController,
  pageQueries,
  pageQueryKey,
  pageRetryDelay,
  shouldRetryPage,
} from '../src/page-client';

const page = {
  schemaVersion: 1 as const,
  slug: 'home',
  kind: 'home' as const,
  title: { en: 'Home', ar: 'الرئيسية' },
  version: 1,
  publishedAt: 1,
  sections: [],
};
const answer = (status: number, body: unknown = page) =>
  vi.fn(async () => ({ status, text: async () => (body === '' ? '' : JSON.stringify(body)) }));
/** Looked up on each call, so that `vi.useFakeTimers` takes effect. */
const clock = () =>
  globalThis as typeof globalThis & {
    setTimeout(run: () => void, ms: number): unknown;
    clearTimeout(id: unknown): void;
  };
const timers = {
  after(ms: number, run: () => void) {
    const id = clock().setTimeout(run, ms);
    return () => clock().clearTimeout(id);
  },
};

afterEach(() => vi.useRealTimers());

describe('createPageClient', () => {
  it('requests a published page and validates the response', async () => {
    const request = answer(200);
    await expect(createPageClient(request).get('home')).resolves.toEqual(page);
    expect(request).toHaveBeenCalledWith('/pages/home', { signal: undefined });
  });

  it('encodes custom slugs and preserves API failures', async () => {
    const request = answer(404, {});
    await expect(createPageClient(request).get('investing-basics')).rejects.toMatchObject({
      kind: 'http',
      status: 404,
    });
    expect(request).toHaveBeenCalledWith('/pages/investing-basics', { signal: undefined });
  });

  it('revalidates the cached page and keeps it on a 304', async () => {
    const request = answer(304, '');
    await expect(createPageClient(request).get('home', { cached: page })).resolves.toBe(page);
    expect(request).toHaveBeenCalledWith('/pages/home', {
      signal: undefined,
      headers: { 'if-none-match': pageEtag(page) },
    });
  });

  it('does not offer a cached page of another slug', async () => {
    const request = answer(200, { ...page, slug: 'basics' });
    await createPageClient(request).get('basics', { cached: page });
    expect(request).toHaveBeenCalledWith('/pages/basics', { signal: undefined });
  });

  it('treats a 304 without a cached page as an error, not as a page', async () => {
    await expect(createPageClient(answer(304, '')).get('home')).rejects.toMatchObject({
      kind: 'http',
      status: 304,
    });
  });

  it('gives up on a stalled answer as a network error', async () => {
    vi.useFakeTimers();
    const stalled = vi.fn(() => new Promise<never>(() => {}));
    const result = createPageClient(stalled, { ...timers, timeoutMs: 5_000 }).get('home');
    const settled = expect(result).rejects.toMatchObject({ kind: 'network' });
    await vi.advanceTimersByTimeAsync(5_000);
    await settled;
    expect(vi.getTimerCount()).toBe(0);
  });

  it('includes a slow body in the deadline', async () => {
    vi.useFakeTimers();
    const slowBody = vi.fn(async () => ({
      status: 200,
      text: () => new Promise<string>(() => {}),
    }));
    const result = createPageClient(slowBody, { ...timers, timeoutMs: 1_000 }).get('home');
    const settled = expect(result).rejects.toBeInstanceOf(ApiError);
    await vi.advanceTimersByTimeAsync(1_000);
    await settled;
  });
});

describe('retries', () => {
  it('retries only what can work a moment later, three times at most', () => {
    expect(shouldRetryPage(0, new ApiError('network'))).toBe(true);
    expect(shouldRetryPage(0, new ApiError('http', 503))).toBe(true);
    expect(shouldRetryPage(0, new ApiError('http', 429))).toBe(true);
    expect(shouldRetryPage(0, new ApiError('http', 404))).toBe(false);
    expect(shouldRetryPage(0, new ApiError('invalid_response', 200))).toBe(false);
    expect(shouldRetryPage(0, new Error('bug'))).toBe(false);
    expect(shouldRetryPage(3, new ApiError('network'))).toBe(false);
  });

  it('backs off exponentially with jitter and a cap', () => {
    expect(pageRetryDelay(0, () => 1)).toBe(1_000);
    expect(pageRetryDelay(2, () => 1)).toBe(4_000);
    expect(pageRetryDelay(2, () => 0)).toBe(2_000);
    expect(pageRetryDelay(10, () => 1)).toBe(15_000);
  });
});

describe('pageQueries', () => {
  it('sends the cached version on the next fetch', async () => {
    const queries = new QueryClient();
    const get = vi.fn(async () => page);
    const options = pageQueries({ get }).page('home');
    await queries.fetchQuery(options);
    await queries.fetchQuery({ ...options, staleTime: 0 });
    expect(get).toHaveBeenLastCalledWith('home', expect.objectContaining({ cached: page }));
  });

  it('keeps the last good page when a refetch fails', async () => {
    const queries = new QueryClient();
    queries.setQueryData(pageQueryKey('home'), page);
    const options = {
      ...pageQueries({ get: () => Promise.reject(new ApiError('http', 404)) }).page('home'),
      retry: false,
    };
    await queries.fetchQuery({ ...options, staleTime: 0 }).catch(() => {});
    expect(queries.getQueryData(pageQueryKey('home'))).toBe(page);
  });
});

describe('createPageSync', () => {
  const setup = () => {
    const queries = new QueryClient();
    queries.setQueryData(pageQueryKey('home'), { ...page, version: 3 });
    const invalidate = vi.spyOn(queries, 'invalidateQueries');
    return { sync: createPageSync(queries), invalidate };
  };

  it('refetches a page only when the CMS has a newer version', () => {
    const { sync, invalidate } = setup();
    sync.onLayoutUpdated({ slug: 'home', version: 3 });
    expect(invalidate).not.toHaveBeenCalled();
    sync.onLayoutUpdated({ slug: 'home', version: 4 });
    sync.onLayoutUpdated({ slug: 'never-loaded', version: 1 });
    expect(invalidate.mock.calls).toEqual([
      [{ queryKey: pageQueryKey('home') }],
      [{ queryKey: pageQueryKey('never-loaded') }],
    ]);
  });

  it('checks every page again after a reconnect, not on the first connect', () => {
    const { sync, invalidate } = setup();
    sync.onStatus('connecting');
    sync.onStatus('live');
    expect(invalidate).not.toHaveBeenCalled();
    sync.onStatus('reconnecting');
    sync.onStatus('live');
    sync.onStatus('live');
    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['page'] });
  });

  it('also checks after the socket was closed for a while and opens again', () => {
    const { sync, invalidate } = setup();
    sync.onStatus('live');
    sync.onStatus('idle');
    sync.onStatus('connecting');
    sync.onStatus('live');
    expect(invalidate).toHaveBeenCalledOnce();
  });
});

describe('isUnreachable', () => {
  it('counts only a missing or overloaded CMS, so a 404 never keeps an old page', () => {
    expect(isUnreachable(new ApiError('network'))).toBe(true);
    expect(isUnreachable(new ApiError('http', 502))).toBe(true);
    expect(isUnreachable(new ApiError('http', 404))).toBe(false);
    expect(isUnreachable(new ApiError('invalid_response', 200))).toBe(false);
  });
});

describe('deadline abort', () => {
  it('aborts the platform request at the deadline, and when the screen goes away', async () => {
    vi.useFakeTimers();
    // The platform's controller. Core is typed without DOM or Node globals.
    const { AbortController } = globalThis as unknown as {
      AbortController: new () => PageAbortController;
    };
    const signals: { aborted: boolean }[] = [];
    const stalled = vi.fn((_path: string, init: { signal?: object }) => {
      signals.push(init.signal as { aborted: boolean });
      return new Promise<never>(() => {});
    });
    const client = createPageClient(stalled, {
      ...timers,
      abortController: () => new AbortController(),
      timeoutMs: 1_000,
    });

    const timedOut = expect(client.get('home')).rejects.toMatchObject({ kind: 'network' });
    await vi.advanceTimersByTimeAsync(1_000);
    await timedOut;
    expect(signals[0]?.aborted).toBe(true);

    const screen = new AbortController();
    void client.get('home', { signal: screen.signal }).catch(() => {});
    screen.abort();
    expect(signals[1]?.aborted).toBe(true);
  });
});
