// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { AuthState } from '../src/auth';
import { ApiError, type HttpResponse } from '../src/http';
import { WATCHLIST_QUERY_KEY, useWatchlistToggle } from '../src/watchlist';
import {
  createWatchlistClient,
  type WatchlistOptions,
  type WatchlistRequest,
} from '../src/watchlist';

const ALICE = 'ad1a500d-9205-421a-8dd0-10957dce8177';

function reply(body: unknown, status = 200): HttpResponse {
  return { status, text: async () => JSON.stringify(body) };
}

function authFor(status: 'guest' | 'signed_in' = 'guest') {
  let current: AuthState =
    status === 'guest'
      ? { status: 'guest', user: null }
      : {
          status: 'signed_in',
          user: { id: ALICE, email: 'a@example.org', name: 'A', pictureUrl: null, role: 'user' },
        };
  const authorized = async <T extends { status: number }>(
    send: (token: string) => Promise<T>,
  ): Promise<T> => send('access-token');
  const listeners = new Set<() => void>();
  return {
    getState: () => current,
    restore: vi.fn(async () => current),
    authorized,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    setState(next: AuthState) {
      current = next;
      for (const listener of listeners) listener();
    },
  } satisfies WatchlistOptions['auth'] & { setState(next: AuthState): void };
}

function storage(initial: string | null = null) {
  let value = initial;
  return {
    read: vi.fn(async () => value),
    write: vi.fn(async (next: string) => void (value = next)),
    clear: vi.fn(async () => void (value = null)),
  } satisfies WatchlistOptions['storage'];
}

function makeClient(
  auth: ReturnType<typeof authFor>,
  request: WatchlistRequest,
  stored: string | null = null,
  now = () => 1_000,
) {
  return createWatchlistClient({ auth, request, storage: storage(stored), now });
}

describe('watchlist client', () => {
  it('persists a guest list locally and keeps newest items first', async () => {
    const auth = authFor();
    const request = vi.fn<WatchlistRequest>();
    const client = makeClient(
      auth,
      request,
      null,
      vi.fn<() => number>().mockReturnValueOnce(100).mockReturnValueOnce(200),
    );

    await client.set('AAPL', true);
    await client.set('MSFT', true);

    expect((await client.list()).items).toEqual([
      { symbol: 'MSFT', addedAt: 200 },
      { symbol: 'AAPL', addedAt: 100 },
    ]);
    expect(request).not.toHaveBeenCalled();
  });

  it('keeps the guest list usable when storage writes fail', async () => {
    const auth = authFor();
    const problems = vi.fn();
    const failingStorage = {
      read: vi.fn(async () => null),
      write: vi.fn(async () => {
        throw new Error('Keychain unavailable');
      }),
      clear: vi.fn(async () => {}),
    };
    const client = createWatchlistClient({
      auth,
      request: vi.fn<WatchlistRequest>(),
      storage: failingStorage,
      onProblem: problems,
      now: () => 10,
    });

    await expect(client.set('AAPL', true)).resolves.toMatchObject({
      items: [{ symbol: 'AAPL', addedAt: 10 }],
    });
    expect(await client.list()).toEqual({ items: [{ symbol: 'AAPL', addedAt: 10 }] });
    expect(problems).toHaveBeenCalledWith('storage', expect.any(Error));
  });

  it('merges guest items once, sharing concurrent calls and suppressing repeat counts', async () => {
    const auth = authFor('signed_in');
    const request = vi.fn<WatchlistRequest>(async ({ method, path, body }) => {
      expect(method).toBe('POST');
      expect(path).toBe('/watchlist/merge');
      expect(body).toEqual({ items: [{ symbol: 'AAPL', addedAt: 5 }] });
      return reply({ items: [{ symbol: 'AAPL', addedAt: 5 }], added: 1 });
    });
    const client = makeClient(auth, request, JSON.stringify([{ symbol: 'AAPL', addedAt: 5 }]));

    const [first, second] = await Promise.all([
      client.mergeGuestWatchlist(),
      client.mergeGuestWatchlist(),
    ]);
    const repeat = await client.mergeGuestWatchlist();

    expect(first.added).toBe(1);
    expect(second.added).toBe(1);
    expect(repeat).toEqual({ items: [{ symbol: 'AAPL', addedAt: 5 }], added: 0 });
    expect(request).toHaveBeenCalledOnce();
  });

  it('queues signed-in changes during an outage and flushes the desired state later', async () => {
    const auth = authFor('signed_in');
    const request = vi
      .fn<WatchlistRequest>()
      .mockRejectedValueOnce(new ApiError('network'))
      .mockResolvedValueOnce(reply({ items: [{ symbol: 'AAPL', addedAt: 20 }] }));
    const client = makeClient(auth, request, null, () => 20);

    await expect(client.set('AAPL', true)).resolves.toEqual({
      items: [{ symbol: 'AAPL', addedAt: 20 }],
      queued: true,
    });
    expect(client.pendingChanges()).toBe(1);

    await expect(client.flushOfflineQueue()).resolves.toEqual({ flushed: 1, pending: 0 });
    expect(client.pendingChanges()).toBe(0);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1]?.[0]).toMatchObject({
      method: 'PUT',
      path: '/watchlist/AAPL',
      token: 'access-token',
    });
  });

  it('does not carry a queued mutation across sign-out into another account', async () => {
    const auth = authFor('signed_in');
    const request = vi.fn<WatchlistRequest>().mockRejectedValue(new ApiError('network'));
    const client = makeClient(auth, request, null, () => 20);

    await client.set('AAPL', true);
    auth.setState({ status: 'guest', user: null });
    auth.setState({
      status: 'signed_in',
      user: {
        id: 'b5b1c1de-3f0c-4c39-9a35-6b2f6a0b8f11',
        email: 'b@example.org',
        name: 'B',
        pictureUrl: null,
        role: 'user',
      },
    });

    await expect(client.flushOfflineQueue()).resolves.toEqual({ flushed: 0, pending: 0 });
    expect(request).toHaveBeenCalledOnce();
  });
});

describe('watchlist query mutations', () => {
  function wrapper(queryClient: QueryClient) {
    return ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);
  }

  it('rolls back an optimistic toggle when the request fails', async () => {
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const previous = { items: [{ symbol: 'AAPL', addedAt: 10 }] };
    queryClient.setQueryData(WATCHLIST_QUERY_KEY, previous);
    const client = {
      set: vi.fn().mockRejectedValue(new ApiError('http', 500)),
    } as unknown as ReturnType<typeof createWatchlistClient>;
    const { result } = renderHook(() => useWatchlistToggle(client, () => 20), {
      wrapper: wrapper(queryClient),
    });

    await act(async () => {
      await expect(
        result.current.mutateAsync({ symbol: 'AAPL', enabled: false }),
      ).rejects.toMatchObject({
        status: 500,
      });
    });

    expect(queryClient.getQueryData(WATCHLIST_QUERY_KEY)).toEqual(previous);
    queryClient.clear();
  });

  it('exposes one inverse mutation for an undo toast', async () => {
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    queryClient.setQueryData(WATCHLIST_QUERY_KEY, { items: [] });
    const client = {
      set: vi.fn(async (symbol: string, enabled: boolean) => ({
        items: enabled ? [{ symbol, addedAt: 20 }] : [],
        queued: false,
      })),
    } as unknown as ReturnType<typeof createWatchlistClient>;
    const { result } = renderHook(() => useWatchlistToggle(client, () => 20), {
      wrapper: wrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync({ symbol: 'AAPL', enabled: true });
      await result.current.undo();
    });

    expect(client.set).toHaveBeenNthCalledWith(1, 'AAPL', true);
    expect(client.set).toHaveBeenNthCalledWith(2, 'AAPL', false);
    expect(queryClient.getQueryData(WATCHLIST_QUERY_KEY)).toEqual({ items: [] });
    queryClient.clear();
  });

  it('keeps the optimistic cache when a toggle is queued offline', async () => {
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    queryClient.setQueryData(WATCHLIST_QUERY_KEY, { items: [] });
    const client = {
      set: vi.fn(async (symbol: string) => ({
        items: [{ symbol, addedAt: 20 }],
        queued: true,
      })),
    } as unknown as ReturnType<typeof createWatchlistClient>;
    const { result } = renderHook(() => useWatchlistToggle(client, () => 20), {
      wrapper: wrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync({ symbol: 'AAPL', enabled: true });
    });

    expect(queryClient.getQueryData(WATCHLIST_QUERY_KEY)).toEqual({
      items: [{ symbol: 'AAPL', addedAt: 20 }],
    });
    queryClient.clear();
  });
});
