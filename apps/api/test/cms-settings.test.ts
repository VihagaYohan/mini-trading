import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { cmsSettingsSchema } from '@mini/contracts';
import { registerCmsMetadataRoutes } from '../src/adapters/in/http/cms.routes';
import { registerErrorHandling } from '../src/adapters/in/http/errors';
import type { Pages } from '../src/application/pages';
import { loadConfig } from '../src/config';

function setup(env: Record<string, string> = {}) {
  const app = Fastify({ logger: false });
  const config = loadConfig({ CMS_ADMIN_EMAILS: 'admin@example.test', ...env });
  registerErrorHandling(app);
  registerCmsMetadataRoutes(
    app,
    {} as Pages,
    {
      verifyAccessToken: async (token) => (token === 'admin' || token === 'user' ? token : null),
      verifyAdminAccessToken: async (token, emails) =>
        token === 'admin' && emails.includes('admin@example.test') ? token : null,
    },
    config.CMS_ADMIN_EMAILS,
    config,
    { now: () => 0 },
  );
  return app;
}

describe('CMS Settings endpoint', () => {
  it('returns configured links and honestly identifies unavailable services', async () => {
    const app = setup({
      CMS_POSTHOG_URL: 'https://analytics.example.test/project/1',
      CMS_WEB_PREVIEW_URL: 'http://localhost:5174',
    });
    try {
      const response = await app.inject({
        method: 'GET',
        url: '/cms/settings',
        headers: { authorization: 'Bearer admin' },
      });
      expect(response.statusCode).toBe(200);
      expect(cmsSettingsSchema.parse(response.json())).toEqual({
        environment: 'development',
        adminEmails: ['admin@example.test'],
        allowedExternalDomains: ['example.com', 'help.example.com'],
        connectedServices: [
          {
            name: 'PostHog',
            status: 'configured',
            href: 'https://analytics.example.test/project/1',
          },
          { name: 'Web preview', status: 'configured', href: 'http://localhost:5174' },
          { name: 'Mobile preview', status: 'not_configured', href: null },
        ],
      });
    } finally {
      await app.close();
    }
  });

  it('requires an allowlisted session and leaves every service unconfigured by default', async () => {
    const app = setup();
    try {
      expect((await app.inject({ method: 'GET', url: '/cms/settings' })).statusCode).toBe(401);
      expect(
        (
          await app.inject({
            method: 'GET',
            url: '/cms/settings',
            headers: { authorization: 'Bearer user' },
          })
        ).statusCode,
      ).toBe(403);
      const response = await app.inject({
        method: 'GET',
        url: '/cms/settings',
        headers: { authorization: 'Bearer admin' },
      });
      expect(cmsSettingsSchema.parse(response.json()).connectedServices).toEqual([
        { name: 'PostHog', status: 'not_configured', href: null },
        { name: 'Web preview', status: 'not_configured', href: null },
        { name: 'Mobile preview', status: 'not_configured', href: null },
      ]);
    } finally {
      await app.close();
    }
  });
});
