import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config';

describe('config', () => {
  it('works without any variable, and .env.example lists exactly the defaults', () => {
    const example = parseEnv(readFileSync(new URL('../.env.example', import.meta.url), 'utf8'));
    const defaults = loadConfig({});
    expect(Object.keys(example).sort()).toEqual(Object.keys(defaults).sort());
    expect(loadConfig(example)).toEqual(defaults);
  });

  it('reads values, and an empty one as not set', () => {
    const config = loadConfig({ PORT: '', CORS_ORIGINS: 'https://a.com, https://b.com', X: '1' });
    expect(config).toMatchObject({ PORT: 4000, CORS_ORIGINS: ['https://a.com', 'https://b.com'] });
  });

  it('accepts optional dashboard and preview links without deriving them from auth or CORS settings', () => {
    expect(
      loadConfig({
        CMS_POSTHOG_URL: 'https://analytics.example.test/project/1',
        CMS_WEB_PREVIEW_URL: 'http://localhost:5174',
        CMS_MOBILE_PREVIEW_URL: '',
      }),
    ).toMatchObject({
      CMS_POSTHOG_URL: 'https://analytics.example.test/project/1',
      CMS_WEB_PREVIEW_URL: 'http://localhost:5174',
    });
    expect(loadConfig({}).CMS_MOBILE_PREVIEW_URL).toBeUndefined();
  });

  it.each([
    'javascript:alert(1)',
    'ftp://example.test',
    'https://user:password@example.test',
    'https://example.test\\@other.test',
  ])('rejects unsafe preview destinations (%s)', (url) => {
    expect(() => loadConfig({ CMS_WEB_PREVIEW_URL: url })).toThrow(/CMS_WEB_PREVIEW_URL/);
  });

  it('requires HTTPS for configured service links in production', () => {
    expect(() =>
      loadConfig({ NODE_ENV: 'production', CMS_WEB_PREVIEW_URL: 'http://localhost:5174' }),
    ).toThrow(/CMS_WEB_PREVIEW_URL[^]*HTTPS/);
    expect(
      loadConfig({ NODE_ENV: 'production', CMS_WEB_PREVIEW_URL: 'https://web.example.test' })
        .CMS_WEB_PREVIEW_URL,
    ).toBe('https://web.example.test');
  });

  it('accepts a development local admin only when it is allowlisted', () => {
    expect(
      loadConfig({
        DATABASE_URL: 'postgres://mini:password@localhost:5432/mini',
        LOCAL_AUTH_ENABLED: 'true',
        LOCAL_AUTH_EMAIL: 'Admin@Example.org',
        CMS_ADMIN_EMAILS: 'admin@example.org',
      }),
    ).toMatchObject({
      LOCAL_AUTH_ENABLED: true,
      LOCAL_AUTH_EMAIL: 'admin@example.org',
      CMS_ADMIN_EMAILS: ['admin@example.org'],
    });
  });

  it.each([
    [{ LOCAL_AUTH_ENABLED: 'true' }, 'DATABASE_URL'],
    [
      {
        DATABASE_URL: 'postgres://mini:password@localhost:5432/mini',
        LOCAL_AUTH_ENABLED: 'true',
      },
      'LOCAL_AUTH_EMAIL',
    ],
    [
      {
        DATABASE_URL: 'postgres://mini:password@localhost:5432/mini',
        LOCAL_AUTH_ENABLED: 'true',
        LOCAL_AUTH_EMAIL: 'admin@example.org',
        CMS_ADMIN_EMAILS: 'other@example.org',
      },
      'LOCAL_AUTH_EMAIL',
    ],
    [
      {
        DATABASE_URL: 'postgres://mini:password@localhost:5432/mini',
        LOCAL_AUTH_ENABLED: 'true',
        LOCAL_AUTH_EMAIL: 'admin@example.org',
        CMS_ADMIN_EMAILS: 'admin@example.org',
        NODE_ENV: 'production',
      },
      'LOCAL_AUTH_ENABLED',
    ],
    [
      {
        DATABASE_URL: 'postgres://mini:password@localhost:5432/mini',
        LOCAL_AUTH_ENABLED: 'true',
        LOCAL_AUTH_EMAIL: 'admin@example.org',
        CMS_ADMIN_EMAILS: 'admin@example.org',
        NODE_ENV: 'production',
        LOCAL_AUTH_PASSWORD: 'too short',
      },
      'LOCAL_AUTH_PASSWORD',
    ],
  ] as const)('rejects unsafe local auth configuration (%s)', (env, path) => {
    expect(() => loadConfig(env)).toThrow(new RegExp(path));
  });

  it('allows the local sign-in in production behind a password', () => {
    expect(
      loadConfig({
        DATABASE_URL: 'postgres://mini:password@localhost:5432/mini',
        LOCAL_AUTH_ENABLED: 'true',
        LOCAL_AUTH_EMAIL: 'admin@example.org',
        CMS_ADMIN_EMAILS: 'admin@example.org',
        NODE_ENV: 'production',
        LOCAL_AUTH_PASSWORD: 'a demo password of some length',
      }),
    ).toMatchObject({ LOCAL_AUTH_ENABLED: true, NODE_ENV: 'production' });
  });

  it('accepts a demo account that is not a CMS admin', () => {
    expect(
      loadConfig({
        DATABASE_URL: 'postgres://mini:password@localhost:5432/mini',
        NODE_ENV: 'production',
        DEMO_AUTH_EMAIL: 'Demo@Example.com',
        DEMO_AUTH_PASSWORD: 'MiniTrade-Demo-2026',
        CMS_ADMIN_EMAILS: 'admin@example.org',
      }),
    ).toMatchObject({ DEMO_AUTH_EMAIL: 'demo@example.com', DEMO_AUTH_NAME: 'Demo Reviewer' });
  });

  it.each([
    [{ DEMO_AUTH_EMAIL: 'demo@example.com', DEMO_AUTH_PASSWORD: 'MiniTrade-Demo' }, 'DATABASE_URL'],
    [
      {
        DATABASE_URL: 'postgres://mini:password@localhost:5432/mini',
        DEMO_AUTH_EMAIL: 'demo@example.com',
      },
      'DEMO_AUTH_PASSWORD',
    ],
    [
      {
        DATABASE_URL: 'postgres://mini:password@localhost:5432/mini',
        DEMO_AUTH_PASSWORD: 'MiniTrade-Demo',
      },
      'DEMO_AUTH_EMAIL',
    ],
    [
      {
        DATABASE_URL: 'postgres://mini:password@localhost:5432/mini',
        DEMO_AUTH_EMAIL: 'admin@example.org',
        DEMO_AUTH_PASSWORD: 'MiniTrade-Demo',
        CMS_ADMIN_EMAILS: 'Admin@example.org',
      },
      'DEMO_AUTH_EMAIL',
    ],
  ] as const)('rejects an unsafe demo account (%s)', (env, path) => {
    expect(() => loadConfig(env)).toThrow(new RegExp(path));
  });

  it('rejects paths in Cloud SQL connection names', () => {
    expect(() => loadConfig({ CLOUD_SQL_CONNECTION_NAME: '../db' })).toThrow(
      /CLOUD_SQL_CONNECTION_NAME/,
    );
  });

  it.each(['https://a.com/', 'https://a.com/app', 'HTTPS://A.com'])(
    'refuses %s, which never equals an Origin header',
    (origin) => {
      expect(() => loadConfig({ CORS_ORIGINS: origin })).toThrow(/CORS_ORIGINS[^]*trailing slash/);
    },
  );

  it('names every wrong variable', () => {
    const load = () => loadConfig({ PORT: 'abc', TICK_INTERVAL_MS: '1', CORS_ORIGINS: '*' });
    expect(load).toThrow(/PORT[^]*CORS_ORIGINS[^]*TICK_INTERVAL_MS/);
  });
});
