import { describe, expect, it, vi } from 'vitest';
import type { AuthClient } from '@mini/core/auth';
import { createCmsApi, slugInputSchema } from './client';

const page = {
  id: '00000000-0000-4000-8000-000000000001',
  slug: 'home',
  kind: 'home' as const,
  title: { en: 'Home', ar: 'الرئيسية' },
  draftUpdatedAt: 1766059200000,
  publishedVersion: 3,
  draftVersion: 3,
  lastEditedBy: 'Maya Ali',
};

function apiFor(response: Response) {
  const authorized = vi.fn(async (request: (token: string) => Promise<Response>) =>
    request('access-token'),
  );
  const api = createCmsApi(
    { authorized } as unknown as Pick<AuthClient, 'authorized'>,
    'https://api.example.com',
  );
  return { api, authorized, response };
}

describe('CMS API client', () => {
  it('parses the page list and sends the access token', async () => {
    const response = new Response(JSON.stringify([page]), { status: 200 });
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response);
    const { api, authorized } = apiFor(response);

    await expect(api.listPages()).resolves.toEqual([page]);
    expect(authorized).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/cms/pages'),
      expect.objectContaining({ headers: { authorization: 'Bearer access-token' } }),
    );
    fetchMock.mockRestore();
  });

  it('preserves forbidden responses for the access boundary', async () => {
    const response = new Response(
      JSON.stringify({
        error: { code: 'forbidden', message: 'Admin access required', requestId: 'req-1' },
      }),
      { status: 403 },
    );
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(response);
    const { api } = apiFor(response);

    await expect(api.listPages()).rejects.toMatchObject({ kind: 'http', status: 403 });
    vi.restoreAllMocks();
  });
});

describe('CMS slug validation', () => {
  it('accepts URL-safe slugs and rejects ambiguous paths', () => {
    expect(slugInputSchema.parse('investing-101')).toBe('investing-101');
    expect(slugInputSchema.safeParse('Investing 101').success).toBe(false);
    expect(slugInputSchema.safeParse('page/child').success).toBe(false);
  });
});
