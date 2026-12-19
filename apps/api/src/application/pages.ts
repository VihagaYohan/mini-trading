import type {
  CmsPageContent,
  CmsPageRecord,
  CmsPageVersion,
  CmsPageRevision,
  PageStore,
} from './ports/pages';

export class Pages {
  constructor(private readonly store: PageStore) {}

  list() {
    return this.store.list();
  }

  listDrafts() {
    return this.store.listDrafts();
  }

  listActivity() {
    return this.store.listActivity(100);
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
    expectedRevision?: CmsPageRevision,
  ): Promise<CmsPageRecord> {
    return this.store.saveDraft(slug, content, actor, now, expectedRevision);
  }

  publish(
    slug: string,
    note: string | undefined,
    actor: string,
    now: number,
    expectedRevision?: CmsPageRevision,
  ) {
    return this.store.publish(slug, note, actor, now, expectedRevision);
  }

  versions(slug: string): Promise<readonly CmsPageVersion[]> {
    return this.store.versions(slug);
  }

  rollback(
    slug: string,
    version: number,
    actor: string,
    now: number,
    expectedRevision?: CmsPageRevision,
  ) {
    return this.store.rollback(slug, version, actor, now, expectedRevision);
  }
}
