import { pageSchema, type Page } from '@mini/contracts';
import { requestJson, type HttpResponse } from './http';

export type PageRequest = (path: string, signal?: object) => Promise<HttpResponse>;

export interface PageClient {
  get(slug: string, signal?: object): Promise<Page>;
}

/** Public page reads are deliberately separate from the CMS write client. */
export function createPageClient(request: PageRequest): PageClient {
  return {
    get(slug, signal) {
      return requestJson(
        () => request(`/pages/${encodeURIComponent(slug)}`, signal),
        pageSchema,
        signal,
      );
    },
  };
}
