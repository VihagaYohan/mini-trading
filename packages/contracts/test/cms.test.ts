import { describe, expect, it } from 'vitest';
import {
  CMS_WIDGETS,
  cmsActivityResponseSchema,
  cmsNavigationResponseSchema,
  cmsSettingsSchema,
  cmsTranslationsResponseSchema,
  cmsWidgetRegistryResponseSchema,
} from '../src';

describe('CMS contracts', () => {
  it('keeps the widget registry schema-derived and cross-platform', () => {
    const registry = cmsWidgetRegistryResponseSchema.parse(CMS_WIDGETS);
    expect(registry.length).toBeGreaterThan(10);
    expect(registry.every(({ supportedApps }) => supportedApps.includes('web'))).toBe(true);
    expect(registry.every(({ supportedApps }) => supportedApps.includes('mobile'))).toBe(true);
  });

  it('accepts the metadata payloads used by Content Studio screens', () => {
    expect(cmsTranslationsResponseSchema.parse({ entries: [], locale: 'en' })).toEqual({
      entries: [],
      locale: 'en',
    });
    expect(cmsNavigationResponseSchema.parse([])).toEqual([]);
    const legacyRoute = { name: 'home', path: '/', source: 'system', status: 'published' };
    expect(cmsNavigationResponseSchema.parse([legacyRoute])).toEqual([legacyRoute]);
    expect(cmsActivityResponseSchema.parse([])).toEqual([]);
    const legacyActivity = {
      id: 'home:published:1',
      type: 'published',
      pageSlug: 'home',
      actor: null,
      at: 1,
      summary: 'Published version 1',
    };
    expect(cmsActivityResponseSchema.parse([legacyActivity])).toEqual([legacyActivity]);
    expect(
      cmsSettingsSchema.parse({
        environment: 'development',
        adminEmails: ['admin@example.com'],
        allowedExternalDomains: ['example.com'],
        connectedServices: [{ name: 'Google OAuth', status: 'not_configured', href: null }],
      }),
    ).toMatchObject({ environment: 'development' });
  });
});
