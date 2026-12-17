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
