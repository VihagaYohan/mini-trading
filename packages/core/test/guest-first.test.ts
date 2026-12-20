import type { AuthClient, AuthState } from '../src/auth';
import { describe, expect, it, vi } from 'vitest';

import { createGuestFirstAuth } from '../src/auth';

const USER = {
  id: '00000000-0000-4000-8000-000000000002',
  email: 'demo@example.com',
  name: 'Demo Reviewer',
  pictureUrl: null,
  role: 'user' as const,
};

function fakeClient(restore: () => Promise<AuthState>) {
  let state: AuthState = { status: 'unknown', user: null };
  const listeners = new Set<() => void>();
  const become = (next: AuthState) => {
    state = next;
    for (const listener of listeners) listener();
  };
  const client = {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    restore: vi.fn(restore),
    authorized: vi.fn(),
    signInDemo: vi.fn(async () => become({ status: 'signed_in', user: USER })),
    signOut: vi.fn(async () => become({ status: 'guest', user: null })),
  };
  return { client: client as unknown as AuthClient, fake: client, become };
}

function hint(initial: boolean) {
  const value = { on: initial };
  return { value, has: () => value.on, set: (on: boolean) => void (value.on = on) };
}

describe('guest-first session', () => {
  it('is a guest without asking the API when this browser never signed in', async () => {
    const { client, fake } = fakeClient(async () => ({ status: 'guest', user: null }));
    const auth = createGuestFirstAuth(client, hint(false));

    expect(auth.getState().status).toBe('guest');
    expect((await auth.restore()).status).toBe('guest');
    expect(fake.restore).not.toHaveBeenCalled();
  });

  it('restores a remembered session, and reads as a guest when the API cannot answer', async () => {
    const { client, fake } = fakeClient(() => Promise.reject(new Error('offline')));
    const auth = createGuestFirstAuth(client, hint(true));
    const listener = vi.fn();
    auth.subscribe(listener);

    expect(auth.getState().status).toBe('unknown');
    expect((await auth.restore()).status).toBe('guest');
    expect(fake.restore).toHaveBeenCalledOnce();
    expect(listener).toHaveBeenCalled();
  });

  it('remembers a sign-in and forgets it on sign-out', async () => {
    const { client } = fakeClient(async () => ({ status: 'guest', user: null }));
    const remembered = hint(false);
    const auth = createGuestFirstAuth(client, remembered);

    await auth.signInDemo('demo@example.com', 'MiniTrade-Demo-2026');
    expect(auth.getState()).toMatchObject({ status: 'signed_in', user: { name: 'Demo Reviewer' } });
    expect(remembered.value.on).toBe(true);

    await auth.signOut();
    expect(auth.getState().status).toBe('guest');
    expect(remembered.value.on).toBe(false);
  });

  it('stays a guest and refuses account requests without an API', async () => {
    const auth = createGuestFirstAuth(null, hint(true));
    expect(auth.available).toBe(false);
    expect((await auth.restore()).status).toBe('guest');
    await expect(auth.authorized(async () => ({ status: 200 }))).rejects.toMatchObject({
      kind: 'signed_out',
    });
  });
});
