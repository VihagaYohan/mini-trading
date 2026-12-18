import type { CmsPageContent, CmsPageRecord, CmsPageVersion, PageStore } from './ports/pages';

export class Pages {
  constructor(private readonly store: PageStore) {}

  list() {
    return this.store.list();
  }

  get(slug: string) {
    return this.store.get(slug);
  }

  create(content: CmsPageContent, actor: string, now: number): Promise<CmsPageRecord> {
    return this.store.create(content, actor, now);
  }

  saveDraft(
    slug: string,
    content: CmsPageContent,
    actor: string,
    now: number,
  ): Promise<CmsPageRecord> {
    return this.store.saveDraft(slug, content, actor, now);
  }

  publish(slug: string, note: string | undefined, actor: string, now: number) {
    return this.store.publish(slug, note, actor, now);
  }

  versions(slug: string): Promise<readonly CmsPageVersion[]> {
    return this.store.versions(slug);
  }

  rollback(slug: string, version: number, actor: string, now: number) {
    return this.store.rollback(slug, version, actor, now);
  }
}
