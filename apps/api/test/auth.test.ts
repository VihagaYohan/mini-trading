import { describe, expect, it, vi } from 'vitest';
import { GoogleIdTokens } from '../src/adapters/out/google';
import { Auth } from '../src/application/auth';
import { UnauthenticatedError, UnavailableError } from '../src/application/errors';
import { loadConfig } from '../src/config';
import { buildApp } from '../src/app';

const { verifyIdToken, loadKeys } = vi.hoisted(() => ({
  verifyIdToken: vi.fn(),
  loadKeys: vi.fn(),
}));
vi.mock('google-auth-library', () => ({
  OAuth2Client: class {
    verifyIdToken = verifyIdToken;
    getFederatedSignonCertsAsync = loadKeys;
  },
}));

describe('Google ID tokens', () => {
  const audience = ['test.apps.googleusercontent.com'];
  const verifier = new GoogleIdTokens(audience);
  const claims = {
    sub: 'stable',
    email_verified: true,
    email: 'alice@example.org',
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  it('delegates verification with configured audiences and maps verified claims', async () => {
    verifyIdToken.mockResolvedValueOnce({ getPayload: () => claims });
    expect(await verifier.verify('opaque')).toEqual({
      subject: 'stable',
      name: claims.email,
      email: claims.email,
      pictureUrl: null,
    });
    expect(verifyIdToken).toHaveBeenCalledWith({ idToken: 'opaque', audience });
  });
  it.each([{ sub: '' }, { email_verified: false }, { email: 'invalid' }, { exp: 1 }])(
    'rejects invalid claims %o',
    async (invalid) => {
      verifyIdToken.mockResolvedValueOnce({ getPayload: () => ({ ...claims, ...invalid }) });
      expect(await verifier.verify('opaque')).toBeNull();
    },
  );
  it('rejects library errors before writing accounts or issuing tokens', async () => {
    verifyIdToken.mockRejectedValueOnce(new Error('invalid signature'));
    const store = { create: vi.fn(), rotate: vi.fn(), revoke: vi.fn() };
    const issue = vi.fn();
    const auth = new Auth(verifier, store, { now: Date.now }, issue);
    await expect(auth.signIn('invalid', 'native')).rejects.toBeInstanceOf(UnauthenticatedError);
    expect(store.create).not.toHaveBeenCalled();
    expect(issue).not.toHaveBeenCalled();
  });
  it('reports a Google outage as unavailable, not as a wrong login', async () => {
    loadKeys.mockRejectedValueOnce(new Error('ENOTFOUND www.googleapis.com'));
    await expect(verifier.verify('opaque')).rejects.toMatchObject({
      name: 'Error',
      cause: { message: 'ENOTFOUND www.googleapis.com' },
    });
    loadKeys.mockRejectedValueOnce(new Error('timeout'));
    await expect(verifier.verify('opaque')).rejects.toBeInstanceOf(UnavailableError);
  });
  it('rejects invalid configuration', () => {
    const malformed = () => loadConfig({ DATABASE_URL: 'invalid-private-value' });
    expect(malformed).toThrow(/Invalid environment:[^]*DATABASE_URL/);
    expect(malformed).not.toThrow(/invalid-private-value/);
    expect(() => loadConfig({ GOOGLE_CLIENT_IDS: '*' })).toThrow(/GOOGLE_CLIENT_IDS/);
    expect(() => loadConfig({ DATABASE_URL: 'postgres://localhost' })).toThrow(/DATABASE_URL/);
  });
  it('keeps demo routes available without account configuration', async () => {
    const app = await buildApp(loadConfig({ LOG_LEVEL: 'silent' }), { now: Date.now });
    try {
      expect((await app.inject('/health')).statusCode).toBe(200);
      expect((await app.inject('/watchlist')).statusCode).toBe(404);
    } finally {
      await app.close();
    }
  });
});
