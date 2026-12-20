import cookie from '@fastify/cookie';
import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import {
  registerAuthRoutes,
  registerDemoAuthRoutes,
  registerLocalAuthRoutes,
} from '../src/adapters/in/http/auth.routes';
import { registerErrorHandling } from '../src/adapters/in/http/errors';
import type { Auth } from '../src/application/auth';

const identity = {
  subject: 'local:admin@example.org',
  email: 'admin@example.org',
  name: 'Local CMS Admin',
  pictureUrl: null,
} as const;

function setup(password?: string, now?: () => number) {
  const app = Fastify({ logger: false });
  app.register(cookie);
  registerErrorHandling(app);
  const signInIdentity = vi.fn().mockResolvedValue({
    user: { id: '00000000-0000-4000-8000-000000000001', ...identity },
    credentials: {
      platform: 'web' as const,
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      accessTokenExpiresAt: Date.now() + 60_000,
      refreshExpiresAt: Date.now() + 86_400_000,
    },
  });
  registerLocalAuthRoutes(
    app,
    { signInIdentity } as unknown as Auth,
    ['http://localhost:5173'],
    identity,
    password,
    now,
  );
  return { app, signInIdentity };
}

describe('local authentication route', () => {
  it('registers refresh and logout without enabling Google login', async () => {
    const app = Fastify({ logger: false });
    registerAuthRoutes(app, {} as Auth, ['http://localhost:5173'], { includeGoogle: false });

    expect(app.hasRoute({ method: 'POST', url: '/auth/refresh' })).toBe(true);
    expect(app.hasRoute({ method: 'POST', url: '/auth/logout' })).toBe(true);
    expect(app.hasRoute({ method: 'POST', url: '/auth/google' })).toBe(false);
    await app.close();
  });

  it('creates a web session from a trusted origin', async () => {
    const { app, signInIdentity } = setup();
    const response = await app.inject({
      method: 'POST',
      url: '/auth/local',
      headers: { origin: 'http://localhost:5173' },
      payload: { platform: 'web' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      platform: 'web',
      user: { email: 'admin@example.org', role: 'user' },
    });
    expect(response.headers['set-cookie']?.toString()).toContain('__Host-mini-refresh=');
    expect(signInIdentity).toHaveBeenCalledWith(identity, 'web');
    await app.close();
  });

  it('rejects requests without the trusted browser origin', async () => {
    const { app, signInIdentity } = setup();
    const response = await app.inject({
      method: 'POST',
      url: '/auth/local',
      payload: { platform: 'web' },
    });

    expect(response.statusCode).toBe(401);
    expect(signInIdentity).not.toHaveBeenCalled();
    await app.close();
  });

  it('accepts web sessions only', async () => {
    const { app, signInIdentity } = setup();
    const response = await app.inject({
      method: 'POST',
      url: '/auth/local',
      headers: { origin: 'http://localhost:5173' },
      payload: { platform: 'native' },
    });

    expect(response.statusCode).toBe(400);
    expect(signInIdentity).not.toHaveBeenCalled();
    await app.close();
  });

  it('asks for the password when one is set', async () => {
    const { app, signInIdentity } = setup('a demo password of some length');
    const signIn = (payload: object) =>
      app.inject({
        method: 'POST',
        url: '/auth/local',
        headers: { origin: 'http://localhost:5173' },
        payload: { platform: 'web', ...payload },
      });

    expect((await signIn({})).statusCode).toBe(401);
    expect((await signIn({ password: 'a demo password' })).statusCode).toBe(401);
    expect(signInIdentity).not.toHaveBeenCalled();
    expect((await signIn({ password: 'a demo password of some length' })).statusCode).toBe(200);
    expect(signInIdentity).toHaveBeenCalledOnce();
    await app.close();
  });

  it('stops guessing after ten wrong passwords a minute', async () => {
    let time = 0;
    const { app, signInIdentity } = setup('a demo password of some length', () => time);
    const signIn = (password: string) =>
      app.inject({
        method: 'POST',
        url: '/auth/local',
        headers: { origin: 'http://localhost:5173' },
        payload: { platform: 'web', password },
      });

    for (let attempt = 0; attempt < 10; attempt++)
      expect((await signIn('guess')).statusCode).toBe(401);
    const blocked = await signIn('a demo password of some length');
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json()).toMatchObject({ error: { code: 'rate_limited' } });
    expect(signInIdentity).not.toHaveBeenCalled();
    time = 60_000;
    expect((await signIn('a demo password of some length')).statusCode).toBe(200);
    await app.close();
  });
});

describe('demo account route', () => {
  const account = { email: 'demo@example.com', name: 'Demo Reviewer', password: 'MiniTrade-Demo' };

  function setupDemo(now?: () => number) {
    const app = Fastify({ logger: false });
    app.register(cookie);
    registerErrorHandling(app);
    const signInIdentity = vi.fn(async (_identity: unknown, platform: 'web' | 'native') => ({
      user: {
        id: '00000000-0000-4000-8000-000000000002',
        email: account.email,
        name: account.name,
        pictureUrl: null,
      },
      credentials: {
        platform,
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        accessTokenExpiresAt: Date.now() + 60_000,
        refreshExpiresAt: Date.now() + 86_400_000,
      },
    }));
    registerDemoAuthRoutes(
      app,
      { signInIdentity } as unknown as Auth,
      ['http://localhost:5173'],
      account,
      now,
    );
    const signIn = (payload: object, origin: string | null = 'http://localhost:5173') =>
      app.inject({
        method: 'POST',
        url: '/auth/demo',
        headers: origin ? { origin } : {},
        payload,
      });
    return { app, signIn, signInIdentity };
  }

  it('signs in the demo user as an ordinary user, ignoring email case', async () => {
    const { app, signIn, signInIdentity } = setupDemo();
    const response = await signIn({
      platform: 'web',
      email: 'Demo@Example.com',
      password: 'MiniTrade-Demo',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ user: { email: 'demo@example.com', role: 'user' } });
    expect(response.json()).not.toHaveProperty('refreshToken');
    expect(response.headers['set-cookie']?.toString()).toContain('__Host-mini-refresh=');
    expect(signInIdentity).toHaveBeenCalledWith(
      {
        subject: 'demo:demo@example.com',
        email: 'demo@example.com',
        name: 'Demo Reviewer',
        pictureUrl: null,
      },
      'web',
    );
    await app.close();
  });

  it('refuses a wrong email or password, and web requests from other origins', async () => {
    const { app, signIn, signInIdentity } = setupDemo();
    const good = { platform: 'web', email: account.email, password: account.password };

    expect((await signIn({ ...good, password: 'MiniTrade-demo' })).statusCode).toBe(401);
    expect((await signIn({ ...good, email: 'admin@example.com' })).statusCode).toBe(401);
    expect((await signIn(good, 'https://evil.example')).statusCode).toBe(401);
    expect((await signIn(good, null)).statusCode).toBe(401);
    expect((await signIn({ platform: 'web', email: account.email })).statusCode).toBe(400);
    expect(signInIdentity).not.toHaveBeenCalled();
    await app.close();
  });

  it('gives native apps their refresh token in the body', async () => {
    const { app, signIn } = setupDemo();
    const response = await signIn(
      { platform: 'native', email: account.email, password: account.password },
      null,
    );

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ platform: 'native', refreshToken: 'refresh-token' });
    expect(response.headers['set-cookie']).toBeUndefined();
    await app.close();
  });

  it('stops guessing after ten wrong passwords a minute', async () => {
    let time = 0;
    const { app, signIn } = setupDemo(() => time);
    const attempt = (password: string) =>
      signIn({ platform: 'web', email: account.email, password });

    for (let count = 0; count < 10; count++) expect((await attempt('guess')).statusCode).toBe(401);
    expect((await attempt(account.password)).statusCode).toBe(429);
    time = 60_000;
    expect((await attempt(account.password)).statusCode).toBe(200);
    await app.close();
  });
});
