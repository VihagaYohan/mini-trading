import type {
  CmsPageContent,
  CmsPageRecord,
  CmsPageVersion,
  CmsPageRevision,
  PageStore,
} from './ports/pages';
import type { PageEvents } from './ports/page-events';

const noEvents: PageEvents = { published: () => {} };

export class Pages {
  constructor(
    private readonly store: PageStore,
    private readonly events: PageEvents = noEvents,
  ) {}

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

  async publish(
    slug: string,
    note: string | undefined,
    actor: string,
    now: number,
    expectedRevision?: CmsPageRevision,
  ) {
    return this.announce(await this.store.publish(slug, note, actor, now, expectedRevision));
  }

  versions(slug: string): Promise<readonly CmsPageVersion[]> {
    return this.store.versions(slug);
  }

  async rollback(
    slug: string,
    version: number,
    actor: string,
    now: number,
    expectedRevision?: CmsPageRevision,
  ) {
    return this.announce(await this.store.rollback(slug, version, actor, now, expectedRevision));
  }

  /** After the commit, so that an app that fetches at once already gets the new version. */
  private announce(record: CmsPageRecord): CmsPageRecord {
    if (record.published) {
      this.events.published({ slug: record.summary.slug, version: record.published.version });
    }
    return record;
  }
}
