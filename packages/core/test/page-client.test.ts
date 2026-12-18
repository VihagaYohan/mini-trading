import { describe, expect, it, vi } from 'vitest';
import { createPageClient } from '../src/page-client';

const page = {
  schemaVersion: 1 as const,
  slug: 'home',
  kind: 'home' as const,
  title: { en: 'Home', ar: 'الرئيسية' },
  version: 1,
  publishedAt: 1,
  sections: [],
};

describe('createPageClient', () => {
  it('requests a published page and validates the response', async () => {
    const request = vi.fn(async () => ({ status: 200, text: async () => JSON.stringify(page) }));
    const client = createPageClient(request);

    await expect(client.get('home')).resolves.toEqual(page);
    expect(request).toHaveBeenCalledWith('/pages/home', undefined);
  });

  it('encodes custom slugs and preserves API failures', async () => {
    const request = vi.fn(async () => ({ status: 404, text: async () => '{}' }));
    const client = createPageClient(request);

    await expect(client.get('investing-basics')).rejects.toMatchObject({
      kind: 'http',
      status: 404,
    });
    expect(request).toHaveBeenCalledWith('/pages/investing-basics', undefined);
  });
});
