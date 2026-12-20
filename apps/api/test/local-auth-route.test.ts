import cookie from '@fastify/cookie';
import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import { registerAuthRoutes, registerLocalAuthRoutes } from '../src/adapters/in/http/auth.routes';
import { registerErrorHandling } from '../src/adapters/in/http/errors';
import type { Auth } from '../src/application/auth';

const identity = {
  subject: 'local:admin@example.org',
  email: 'admin@example.org',
  name: 'Local CMS Admin',
  pictureUrl: null,
} as const;

function setup(password?: string) {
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
});
