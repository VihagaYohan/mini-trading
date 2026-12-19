import { and, asc, desc, eq, isNotNull, isNull, ne, or, sql } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import {
  pageContentSchema,
  pageReleaseIssues,
  pageSchema,
  pageVersionSchema,
} from '@mini/contracts';
import {
  PageConflictError,
  PageNotFoundError,
  PageReleaseValidationError,
} from '../../../application/errors';
import type {
  CmsPageActivity,
  CmsPageContent,
  CmsPageRecord,
  CmsPageRevision,
  CmsPageSummary,
  CmsPageVersion,
  PageStore,
  PublishedCmsPage,
} from '../../../application/ports/pages';
import { appUser, cmsPage, cmsPageVersion } from './schema';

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

function summaryOf(
  row: typeof cmsPage.$inferSelect,
  lastEditedBy: string | null | undefined,
): CmsPageSummary {
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    title: { en: row.titleEn, ar: row.titleAr },
    draftUpdatedAt: row.draftUpdatedAt,
    publishedVersion: row.publishedVersion,
    draftVersion: row.draftVersion,
    ...(lastEditedBy ? { lastEditedBy } : {}),
  };
}

async function recordOf(
  db: Database,
  row: typeof cmsPage.$inferSelect,
  versions: readonly CmsPageVersion[],
): Promise<CmsPageRecord> {
  const publishedVersion = row.publishedVersion
    ? versions.find(({ version }) => version === row.publishedVersion)
    : undefined;
  const [editor] = await db
    .select({ name: appUser.name })
    .from(appUser)
    .where(eq(appUser.id, row.draftUpdatedBy));
  return {
    summary: summaryOf(row, editor?.name),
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
  constructor(
    private readonly db: Database,
    private readonly allowedDomains: readonly string[] = [],
  ) {}

  async list() {
    const rows = await this.db
      .select({ page: cmsPage, editorName: appUser.name })
      .from(cmsPage)
      .leftJoin(appUser, eq(cmsPage.draftUpdatedBy, appUser.id))
      .orderBy(asc(cmsPage.slug));
    return rows.map(({ page, editorName }) => summaryOf(page, editorName));
  }

  async listDrafts() {
    const rows = await this.db
      .select({ content: cmsPage.draftContent, publishedVersion: cmsPage.publishedVersion })
      .from(cmsPage)
      .orderBy(asc(cmsPage.slug));
    return rows.map(({ content, publishedVersion }) => ({
      draft: contentOf(content),
      publishedVersion,
    }));
  }

  /** Releases are immutable; draft storage retains only the latest unpublished edit. */
  async listActivity(limit: number): Promise<CmsPageActivity[]> {
    return this.db.transaction(
      async (tx) => {
        const releases = await tx
          .select({
            pageSlug: cmsPage.slug,
            pageTitle: sql<string | null>`${cmsPageVersion.content} -> 'title' ->> 'en'`,
            actorId: cmsPageVersion.publishedBy,
            actor: appUser.email,
            actorName: appUser.name,
            at: cmsPageVersion.publishedAt,
            version: cmsPageVersion.version,
            releaseNote: cmsPageVersion.note,
          })
          .from(cmsPageVersion)
          .innerJoin(cmsPage, eq(cmsPageVersion.pageId, cmsPage.id))
          .innerJoin(appUser, eq(cmsPageVersion.publishedBy, appUser.id))
          .orderBy(
            desc(cmsPageVersion.publishedAt),
            desc(cmsPageVersion.version),
            asc(cmsPage.slug),
          )
          .limit(limit);
        const drafts = await tx
          .select({
            pageSlug: cmsPage.slug,
            pageTitle: cmsPage.titleEn,
            actorId: cmsPage.draftUpdatedBy,
            actor: appUser.email,
            actorName: appUser.name,
            at: cmsPage.draftUpdatedAt,
            version: cmsPage.draftVersion,
            publishedVersion: cmsPage.publishedVersion,
          })
          .from(cmsPage)
          .innerJoin(appUser, eq(cmsPage.draftUpdatedBy, appUser.id))
          .where(
            or(
              isNull(cmsPage.publishedVersion),
              ne(cmsPage.draftVersion, cmsPage.publishedVersion),
            ),
          )
          .orderBy(desc(cmsPage.draftUpdatedAt), desc(cmsPage.draftVersion), asc(cmsPage.slug))
          .limit(limit);

        const activity: CmsPageActivity[] = releases.map((release) => ({
          ...release,
          id: `${release.pageSlug}:published:${release.version}`,
          pageTitle: release.pageTitle?.trim() || release.pageSlug,
          actorName: release.actorName?.trim() || null,
          // Existing versions encode rollbacks in the system-generated release note.
          type: /^Rollback to version [1-9]\d*$/.test(release.releaseNote ?? '')
            ? 'rolled_back'
            : 'published',
          summary: release.releaseNote || `Published version ${release.version}`,
        }));
        for (const { publishedVersion, ...draft } of drafts) {
          const created = publishedVersion === null && draft.version === 1;
          activity.push({
            ...draft,
            actorName: draft.actorName?.trim() || null,
            id: `${draft.pageSlug}:draft:${draft.version}`,
            type: created ? 'created' : 'draft_saved',
            releaseNote: null,
            summary: `${created ? 'Page created' : 'Draft saved'} for ${draft.pageTitle}`,
          });
        }
        return activity
          .sort((a, b) => b.at - a.at || b.version - a.version || a.id.localeCompare(b.id))
          .slice(0, limit);
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    );
  }

  async get(slug: string) {
    const [row] = await this.db.select().from(cmsPage).where(eq(cmsPage.slug, slug));
    if (!row) return null;
    return recordOf(this.db, row, await this.versionsFor(row.id));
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
          draftVersion: 1,
        })
        .returning();
      if (!row) throw new Error('Page insert returned no row');
      return recordOf(this.db, row, []);
    } catch (error) {
      if (isUniqueViolation(error)) throw new PageConflictError('Page slug already exists');
      throw error;
    }
  }

  async saveDraft(
    slug: string,
    content: CmsPageContent,
    actor: string,
    now: number,
    expectedRevision?: CmsPageRevision,
  ) {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(cmsPage)
        .set({
          kind: content.kind,
          titleEn: content.title.en,
          titleAr: content.title.ar,
          draftContent: content,
          draftUpdatedAt: now,
          draftUpdatedBy: actor,
          draftVersion: sql`${cmsPage.draftVersion} + 1`,
        })
        .where(
          and(
            eq(cmsPage.slug, slug),
            expectedRevision ? eq(cmsPage.draftVersion, expectedRevision.draftVersion) : undefined,
            expectedRevision
              ? expectedRevision.publishedVersion === null
                ? isNull(cmsPage.publishedVersion)
                : eq(cmsPage.publishedVersion, expectedRevision.publishedVersion)
              : undefined,
          ),
        )
        .returning();
      if (!row) {
        const [existing] = await tx
          .select({ id: cmsPage.id })
          .from(cmsPage)
          .where(eq(cmsPage.slug, slug));
        if (existing) throw new PageConflictError('Another editor changed this draft');
        throw new PageNotFoundError();
      }
      return recordOf(tx, row, await this.versionsFor(row.id, tx));
    });
  }

  async publish(
    slug: string,
    note: string | undefined,
    actor: string,
    now: number,
    expectedRevision?: CmsPageRevision,
  ) {
    return this.db.transaction(async (tx) => {
      const [row] = await tx.select().from(cmsPage).where(eq(cmsPage.slug, slug)).for('update');
      if (!row) throw new PageNotFoundError();
      checkRevision(row, expectedRevision);
      const content = contentOf(row.draftContent);
      await this.validateRelease(tx, content);
      const version = Math.max(row.draftVersion, (row.publishedVersion ?? 0) + 1);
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
      const [updated] = await tx
        .update(cmsPage)
        .set({
          publishedVersion: version,
          draftVersion: version,
          draftUpdatedAt: now,
          draftUpdatedBy: actor,
        })
        .where(eq(cmsPage.id, row.id))
        .returning();
      if (!updated) throw new PageNotFoundError();
      return recordOf(tx, updated, await this.versionsFor(updated.id, tx));
    });
  }

  async versions(slug: string) {
    const [row] = await this.db
      .select({ id: cmsPage.id })
      .from(cmsPage)
      .where(eq(cmsPage.slug, slug));
    if (!row) throw new PageNotFoundError();
    return this.versionsFor(row.id);
  }

  async rollback(
    slug: string,
    version: number,
    actor: string,
    now: number,
    expectedRevision?: CmsPageRevision,
  ) {
    return this.db.transaction(async (tx) => {
      const [page] = await tx.select().from(cmsPage).where(eq(cmsPage.slug, slug)).for('update');
      if (!page) throw new PageNotFoundError();
      checkRevision(page, expectedRevision);
      const [target] = await tx
        .select()
        .from(cmsPageVersion)
        .where(and(eq(cmsPageVersion.pageId, page.id), eq(cmsPageVersion.version, version)));
      if (!target) throw new PageNotFoundError();
      const content = contentOf(target.content);
      await this.validateRelease(tx, content);
      const nextVersion = Math.max(page.draftVersion, (page.publishedVersion ?? 0) + 1);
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
      const [updated] = await tx
        .update(cmsPage)
        .set({
          kind: content.kind,
          titleEn: content.title.en,
          titleAr: content.title.ar,
          draftContent: content,
          draftUpdatedAt: now,
          draftUpdatedBy: actor,
          draftVersion: nextVersion,
          publishedVersion: nextVersion,
        })
        .where(eq(cmsPage.id, page.id))
        .returning();
      if (!updated) throw new PageNotFoundError();
      return recordOf(tx, updated, await this.versionsFor(updated.id, tx));
    });
  }

  private async validateRelease(db: Database, content: CmsPageContent) {
    const pages = await db
      .select({ slug: cmsPage.slug })
      .from(cmsPage)
      .where(and(eq(cmsPage.kind, 'custom'), isNotNull(cmsPage.publishedVersion)));
    const issues = pageReleaseIssues(
      pageContentSchema.parse(content),
      this.allowedDomains,
      pages.map((page) => page.slug),
    );
    if (issues.length)
      throw new PageReleaseValidationError(
        issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
      );
  }

  private versionsFor(pageId: string, db: Database = this.db) {
    return db
      .select()
      .from(cmsPageVersion)
      .where(eq(cmsPageVersion.pageId, pageId))
      .orderBy(desc(cmsPageVersion.version))
      .then((rows) => rows.map(versionOf));
  }
}

function checkRevision(actual: CmsPageRevision, expected?: CmsPageRevision) {
  if (
    expected &&
    (actual.draftVersion !== expected.draftVersion ||
      actual.publishedVersion !== expected.publishedVersion)
  )
    throw new PageConflictError('Another editor changed this draft');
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
