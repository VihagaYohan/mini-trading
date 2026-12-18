import { and, asc, desc, eq } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { pageContentSchema, pageSchema, pageVersionSchema } from '@mini/contracts';
import { PageConflictError, PageNotFoundError } from '../../../application/errors';
import type {
  CmsPageContent,
  CmsPageRecord,
  CmsPageSummary,
  CmsPageVersion,
  PageStore,
  PublishedCmsPage,
} from '../../../application/ports/pages';
import { cmsPage, cmsPageVersion } from './schema';

type Database = PostgresJsDatabase;

function contentOf(value: unknown): CmsPageContent {
  return pageContentSchema.parse(value) as CmsPageContent;
}

function publishedOf(value: unknown, version: number, publishedAt: number): PublishedCmsPage {
  return pageSchema.parse({ ...contentOf(value), version, publishedAt }) as PublishedCmsPage;
}

function versionOf(row: typeof cmsPageVersion.$inferSelect): CmsPageVersion {
  return pageVersionSchema.parse({
    version: row.version,
    status: row.status,
    content: row.content,
    publishedAt: row.publishedAt,
    publishedBy: row.publishedBy,
    ...(row.note ? { note: row.note } : {}),
  }) as CmsPageVersion;
}

function summaryOf(row: typeof cmsPage.$inferSelect): CmsPageSummary {
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    title: { en: row.titleEn, ar: row.titleAr },
    draftUpdatedAt: row.draftUpdatedAt,
    publishedVersion: row.publishedVersion,
  };
}

function recordOf(
  row: typeof cmsPage.$inferSelect,
  versions: readonly CmsPageVersion[],
): CmsPageRecord {
  const publishedVersion = row.publishedVersion
    ? versions.find(({ version }) => version === row.publishedVersion)
    : undefined;
  return {
    summary: summaryOf(row),
    draft: contentOf(row.draftContent),
    published: publishedVersion
      ? publishedOf(
          publishedVersion.content,
          publishedVersion.version,
          publishedVersion.publishedAt,
        )
      : null,
    versions,
  };
}

export class PostgresPages implements PageStore {
  constructor(private readonly db: Database) {}

  async list() {
    const rows = await this.db.select().from(cmsPage).orderBy(asc(cmsPage.slug));
    return rows.map(summaryOf);
  }

  async get(slug: string) {
    const [row] = await this.db.select().from(cmsPage).where(eq(cmsPage.slug, slug));
    if (!row) return null;
    return recordOf(row, await this.versionsFor(row.id));
  }

  async create(content: CmsPageContent, actor: string, now: number) {
    try {
      const [row] = await this.db
        .insert(cmsPage)
        .values({
          slug: content.slug,
          kind: content.kind,
          titleEn: content.title.en,
          titleAr: content.title.ar,
          draftContent: content,
          draftUpdatedAt: now,
          draftUpdatedBy: actor,
        })
        .returning();
      if (!row) throw new Error('Page insert returned no row');
      return recordOf(row, []);
    } catch (error) {
      if (isUniqueViolation(error)) throw new PageConflictError('Page slug already exists');
      throw error;
    }
  }

  async saveDraft(slug: string, content: CmsPageContent, actor: string, now: number) {
    const [row] = await this.db
      .update(cmsPage)
      .set({
        kind: content.kind,
        titleEn: content.title.en,
        titleAr: content.title.ar,
        draftContent: content,
        draftUpdatedAt: now,
        draftUpdatedBy: actor,
      })
      .where(eq(cmsPage.slug, slug))
      .returning();
    if (!row) throw new PageNotFoundError();
    return recordOf(row, await this.versionsFor(row.id));
  }

  async publish(slug: string, note: string | undefined, actor: string, now: number) {
    await this.db.transaction(async (tx) => {
      const [row] = await tx.select().from(cmsPage).where(eq(cmsPage.slug, slug)).for('update');
      if (!row) throw new PageNotFoundError();
      const content = contentOf(row.draftContent);
      const version = (row.publishedVersion ?? 0) + 1;
      await tx
        .update(cmsPageVersion)
        .set({ status: 'archived' })
        .where(and(eq(cmsPageVersion.pageId, row.id), eq(cmsPageVersion.status, 'published')));
      await tx.insert(cmsPageVersion).values({
        pageId: row.id,
        version,
        content,
        status: 'published',
        note: note ?? null,
        publishedBy: actor,
        publishedAt: now,
      });
      await tx.update(cmsPage).set({ publishedVersion: version }).where(eq(cmsPage.id, row.id));
    });
    const result = await this.get(slug);
    if (!result) throw new PageNotFoundError();
    return result;
  }

  async versions(slug: string) {
    const [row] = await this.db
      .select({ id: cmsPage.id })
      .from(cmsPage)
      .where(eq(cmsPage.slug, slug));
    if (!row) throw new PageNotFoundError();
    return this.versionsFor(row.id);
  }

  async rollback(slug: string, version: number, actor: string, now: number) {
    await this.db.transaction(async (tx) => {
      const [page] = await tx.select().from(cmsPage).where(eq(cmsPage.slug, slug)).for('update');
      if (!page) throw new PageNotFoundError();
      const [target] = await tx
        .select()
        .from(cmsPageVersion)
        .where(and(eq(cmsPageVersion.pageId, page.id), eq(cmsPageVersion.version, version)));
      if (!target) throw new PageNotFoundError();
      const content = contentOf(target.content);
      const nextVersion = (page.publishedVersion ?? 0) + 1;
      await tx
        .update(cmsPageVersion)
        .set({ status: 'archived' })
        .where(and(eq(cmsPageVersion.pageId, page.id), eq(cmsPageVersion.status, 'published')));
      await tx.insert(cmsPageVersion).values({
        pageId: page.id,
        version: nextVersion,
        content,
        status: 'published',
        note: `Rollback to version ${version}`,
        publishedBy: actor,
        publishedAt: now,
      });
      await tx
        .update(cmsPage)
        .set({
          kind: content.kind,
          titleEn: content.title.en,
          titleAr: content.title.ar,
          draftContent: content,
          draftUpdatedAt: now,
          draftUpdatedBy: actor,
          publishedVersion: nextVersion,
        })
        .where(eq(cmsPage.id, page.id));
    });
    const result = await this.get(slug);
    if (!result) throw new PageNotFoundError();
    return result;
  }

  private versionsFor(pageId: string) {
    return this.db
      .select()
      .from(cmsPageVersion)
      .where(eq(cmsPageVersion.pageId, pageId))
      .orderBy(desc(cmsPageVersion.version))
      .then((rows) => rows.map(versionOf));
  }
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'cause' in error &&
    typeof error.cause === 'object' &&
    error.cause !== null &&
    'code' in error.cause &&
    error.cause.code === '23505'
  );
}
