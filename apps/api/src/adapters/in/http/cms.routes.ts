import {
  CMS_WIDGETS,
  ROUTE_PATHS,
  cmsActivityResponseSchema,
  cmsNavigationResponseSchema,
  cmsPreviewResponseSchema,
  cmsSettingsSchema,
  cmsTranslationsResponseSchema,
  cmsWidgetRegistryResponseSchema,
  pageSlugParamsSchema,
  pageContentSchema,
} from '@mini/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Clock } from '../../../application/ports/clock';
import type { AdminSessionVerifier } from '../../../application/ports/watchlist';
import type { Pages } from '../../../application/pages';
import type { Config } from '../../../config';
import {
  ForbiddenError,
  PageNotFoundError,
  UnauthenticatedError,
} from '../../../application/errors';
import { parseInput } from './errors';

const bearer = (request: FastifyRequest) =>
  /^Bearer +([^\s,]+)$/i.exec(request.headers.authorization ?? '')?.[1];

const sourceQuery = (request: FastifyRequest) => {
  const source =
    typeof request.query === 'object' && request.query !== null
      ? (request.query as { source?: unknown }).source
      : undefined;
  return source === 'published' ? 'published' : 'draft';
};

export function registerCmsMetadataRoutes(
  app: FastifyInstance,
  pages: Pages,
  sessions: AdminSessionVerifier,
  adminEmails: readonly string[],
  config: Config,
  clock: Clock,
): void {
  async function admin(request: FastifyRequest) {
    const token = bearer(request);
    if (!token || !(await sessions.verifyAccessToken(token))) throw new UnauthenticatedError();
    const id = await sessions.verifyAdminAccessToken(token, adminEmails);
    if (!id) throw new ForbiddenError();
    return id;
  }

  app.get('/cms/widgets', async (request) => {
    await admin(request);
    return cmsWidgetRegistryResponseSchema.parse(CMS_WIDGETS);
  });

  app.get('/cms/translations', async (request) => {
    await admin(request);
    const summaries = await pages.list();
    const entries = [];
    for (const summary of summaries) {
      const page = await pages.get(summary.slug);
      if (!page) continue;
      const publishedFields = new Map(
        collectLocalizedFields(page.published).map((field) => [field.identity, field.value]),
      );
      for (const field of collectLocalizedFields(page.draft)) {
        const published = publishedFields.get(field.identity);
        entries.push({
          key: `page.${summary.slug}.${field.sectionId ? `${field.sectionId}.` : ''}${field.path}`,
          namespace: `page.${summary.slug}`,
          pageSlug: summary.slug,
          sectionId: field.sectionId,
          fieldPath: field.path,
          en: field.value.en,
          ar: field.value.ar,
          status: translationStatus(field.value, published),
          updatedAt: summary.draftUpdatedAt,
          updatedBy: null,
        });
      }
    }
    return cmsTranslationsResponseSchema.parse({ entries, locale: 'en' });
  });

  app.get('/cms/navigation', async (request) => {
    await admin(request);
    const summaries = await pages.list();
    const system = Object.entries(ROUTE_PATHS).map(([name, path]) => ({
      name,
      path,
      source: 'system' as const,
      status: 'published' as const,
    }));
    const custom = summaries
      .filter(({ kind }) => kind === 'custom')
      .map(({ slug, publishedVersion }) => ({
        name: slug,
        path: `/page/${slug}`,
        source: 'custom' as const,
        status: publishedVersion ? ('published' as const) : ('draft' as const),
      }));
    return cmsNavigationResponseSchema.parse([...system, ...custom]);
  });

  app.get('/cms/activity', async (request) => {
    await admin(request);
    const summaries = await pages.list();
    const activity = [];
    for (const summary of summaries) {
      const page = await pages.get(summary.slug);
      if (!page) continue;
      activity.push({
        id: `${summary.slug}:draft:${summary.draftUpdatedAt}`,
        type: 'draft_saved' as const,
        pageSlug: summary.slug,
        actor: null,
        at: summary.draftUpdatedAt,
        summary: `Draft saved for ${summary.title.en}`,
      });
      for (const version of page.versions) {
        activity.push({
          id: `${summary.slug}:published:${version.version}`,
          type: version.note?.startsWith('Rollback')
            ? ('rolled_back' as const)
            : ('published' as const),
          pageSlug: summary.slug,
          actor: null,
          at: version.publishedAt,
          summary: version.note ?? `Published version ${version.version}`,
        });
      }
    }
    return cmsActivityResponseSchema.parse(activity.sort((a, b) => b.at - a.at).slice(0, 100));
  });

  app.get('/cms/settings', async (request) => {
    await admin(request);
    return cmsSettingsSchema.parse({
      environment: config.NODE_ENV,
      adminEmails,
      allowedExternalDomains: config.ALLOWED_EXTERNAL_DOMAINS,
      connectedServices: [
        {
          name: 'Google OAuth',
          status: config.GOOGLE_CLIENT_IDS ? 'configured' : 'not_configured',
          href: null,
        },
        { name: 'Preview builds', status: 'configured', href: null },
      ],
    });
  });

  app.get('/cms/pages/:slug/preview', async (request) => {
    await admin(request);
    const { slug } = parseInput(pageSlugParamsSchema, request.params);
    const page = await pages.get(slug);
    if (!page) throw new PageNotFoundError();
    const content = (() => {
      if (sourceQuery(request) !== 'published' || !page.published) return page.draft;
      const publishedContent = { ...page.published } as Record<string, unknown>;
      delete publishedContent.version;
      delete publishedContent.publishedAt;
      return publishedContent;
    })();
    return cmsPreviewResponseSchema.parse({
      content: pageContentSchema.parse(content),
      source: content === page.draft ? 'draft' : 'published',
      generatedAt: clock.now(),
    });
  });
}

type LocalizedTextValue = { en: string; ar: string };
type LocalizedField = {
  sectionId: string | null;
  path: string;
  identity: string;
  value: LocalizedTextValue;
};

function collectLocalizedFields(content: unknown): LocalizedField[] {
  if (!content || typeof content !== 'object') return [];
  const record = content as Record<string, unknown>;
  const fields: LocalizedField[] = [
    ...(isLocalizedText(record.title)
      ? [
          {
            sectionId: null,
            path: 'title',
            identity: 'page:title',
            value: record.title,
          },
        ]
      : []),
  ];
  const sections = Array.isArray(record.sections) ? record.sections : [];
  for (const section of sections) {
    if (!section || typeof section !== 'object') continue;
    const sectionRecord = section as Record<string, unknown>;
    const sectionId = typeof sectionRecord.id === 'string' ? sectionRecord.id : 'section';
    collectNestedLocalizedFields(sectionRecord.props, []).forEach(({ path, value }) => {
      fields.push({
        sectionId,
        path: path.join('.'),
        identity: `${sectionId}:${path.join('.')}`,
        value,
      });
    });
  }
  return fields;
}

function collectNestedLocalizedFields(
  value: unknown,
  path: string[],
): { path: string[]; value: LocalizedTextValue }[] {
  if (isLocalizedText(value)) return [{ path, value }];
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, nested]) =>
    collectNestedLocalizedFields(nested, [...path, key]),
  );
}

function translationStatus(
  draft: LocalizedTextValue,
  published: LocalizedTextValue | undefined,
): 'translated' | 'missing' | 'changed' {
  if (!draft.en.trim() || !draft.ar.trim()) return 'missing';
  if (!published || draft.en !== published.en || draft.ar !== published.ar) return 'changed';
  return 'translated';
}

function isLocalizedText(value: unknown): value is LocalizedTextValue {
  return (
    typeof value === 'object' &&
    value !== null &&
    'en' in value &&
    'ar' in value &&
    typeof value.en === 'string' &&
    typeof value.ar === 'string'
  );
}
