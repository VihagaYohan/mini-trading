import {
  cmsPageSchema,
  errorResponseSchema,
  pageSummariesResponseSchema,
  pageVersionsResponseSchema,
  type CmsPage,
  type PageContent,
  type PageSummary,
  type PageVersion,
} from '@mini/contracts';
import { ApiError, type AuthClient } from '@mini/core/auth';
import { cmsConfig } from '@/config';
import { z } from 'zod';

export interface CmsApi {
  listPages(): Promise<readonly PageSummary[]>;
  getPage(slug: string): Promise<CmsPage>;
  createPage(content: PageContent): Promise<CmsPage>;
  saveDraft(slug: string, content: PageContent): Promise<CmsPage>;
  publish(slug: string, note?: string): Promise<CmsPage>;
  versions(slug: string): Promise<readonly PageVersion[]>;
  rollback(slug: string, version: number): Promise<CmsPage>;
}

type ResponseSchema<T> = { safeParse(value: unknown): { success: boolean; data?: T } };

export function createCmsApi(
  auth: Pick<AuthClient, 'authorized'>,
  baseUrl = cmsConfig.apiUrl,
): CmsApi {
  async function request<T>(
    path: string,
    schema: ResponseSchema<T>,
    options: { method?: 'GET' | 'POST' | 'PUT'; body?: unknown } = {},
  ): Promise<T> {
    if (!baseUrl) throw new ApiError('network');
    const response = await auth.authorized((accessToken) =>
      fetch(`${baseUrl}${path}`, {
        method: options.method ?? 'GET',
        headers: {
          authorization: `Bearer ${accessToken}`,
          ...(options.body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      }),
    );
    const raw = await response.json().catch(() => undefined);
    if (!response.ok) {
      const error = errorResponseSchema.safeParse(raw).data?.error;
      throw new ApiError('http', response.status, error);
    }
    const result = schema.safeParse(raw);
    if (!result.success || result.data === undefined) throw new ApiError('invalid_response');
    return result.data;
  }

  return {
    listPages: () => request('/cms/pages', pageSummariesResponseSchema),
    getPage: (slug) => request(`/cms/pages/${encodeURIComponent(slug)}`, cmsPageSchema),
    createPage: (content) =>
      request('/cms/pages', cmsPageSchema, { method: 'POST', body: content }),
    saveDraft: (slug, content) =>
      request(`/cms/pages/${encodeURIComponent(slug)}/draft`, cmsPageSchema, {
        method: 'PUT',
        body: content,
      }),
    publish: (slug, note) =>
      request(`/cms/pages/${encodeURIComponent(slug)}/publish`, cmsPageSchema, {
        method: 'POST',
        body: note ? { note } : {},
      }),
    versions: (slug) =>
      request(`/cms/pages/${encodeURIComponent(slug)}/versions`, pageVersionsResponseSchema),
    rollback: (slug, version) =>
      request(`/cms/pages/${encodeURIComponent(slug)}/rollback`, cmsPageSchema, {
        method: 'POST',
        body: { version },
      }),
  };
}

export const slugInputSchema = z
  .string()
  .trim()
  .min(1, 'Slug is required')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only');
