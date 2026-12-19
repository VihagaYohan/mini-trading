export type CmsPageKind = 'home' | 'stockDetail' | 'custom';
export type CmsPageRevision = { draftVersion: number; publishedVersion: number | null };

export interface CmsPageContent {
  schemaVersion: number;
  slug: string;
  kind: CmsPageKind;
  title: { en: string; ar: string };
  sections: readonly unknown[];
}

export interface PublishedCmsPage extends CmsPageContent {
  version: number;
  publishedAt: number;
}

export interface CmsPageVersion {
  version: number;
  status: 'published' | 'archived';
  content: CmsPageContent;
  publishedAt: number;
  publishedBy: string;
  note?: string;
}

export interface CmsPageSummary {
  id: string;
  slug: string;
  kind: CmsPageKind;
  title: { en: string; ar: string };
  draftUpdatedAt: number;
  publishedVersion: number | null;
  draftVersion?: number;
  lastEditedBy?: string;
}

export interface CmsPageRecord {
  summary: CmsPageSummary;
  draft: CmsPageContent;
  published: PublishedCmsPage | null;
  versions: readonly CmsPageVersion[];
}

export interface CmsPageDraft {
  draft: CmsPageContent;
  publishedVersion: number | null;
}

export interface CmsPageActivity {
  id: string;
  type: 'created' | 'draft_saved' | 'published' | 'rolled_back';
  pageSlug: string;
  pageTitle: string;
  actorId: string;
  actor: string | null;
  actorName: string | null;
  at: number;
  version: number;
  releaseNote: string | null;
  summary: string;
}

export interface PageStore {
  list(): Promise<readonly CmsPageSummary[]>;
  listDrafts(): Promise<readonly CmsPageDraft[]>;
  listActivity(limit: number): Promise<readonly CmsPageActivity[]>;
  get(slug: string): Promise<CmsPageRecord | null>;
  create(content: CmsPageContent, actor: string, now: number): Promise<CmsPageRecord>;
  saveDraft(
    slug: string,
    content: CmsPageContent,
    actor: string,
    now: number,
    expectedRevision?: CmsPageRevision,
  ): Promise<CmsPageRecord>;
  publish(
    slug: string,
    note: string | undefined,
    actor: string,
    now: number,
    expectedRevision?: CmsPageRevision,
  ): Promise<CmsPageRecord>;
  versions(slug: string): Promise<readonly CmsPageVersion[]>;
  rollback(
    slug: string,
    version: number,
    actor: string,
    now: number,
    expectedRevision?: CmsPageRevision,
  ): Promise<CmsPageRecord>;
}
