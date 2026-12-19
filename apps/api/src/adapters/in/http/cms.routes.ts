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
      entries.push({
        key: `page.${summary.slug}.title`,
        namespace: `page.${summary.slug}`,
        en: page.draft.title.en,
        ar: page.draft.title.ar,
        status: 'translated' as const,
        updatedAt: summary.draftUpdatedAt,
        updatedBy: null,
      });
      for (const section of page.draft.sections) {
        const rawSection =
          typeof section === 'object' && section !== null
            ? (section as { id?: unknown; props?: unknown })
            : {};
        const props =
          typeof rawSection.props === 'object' && rawSection.props !== null
            ? (rawSection.props as Record<string, unknown>)
            : {};
        for (const [name, value] of Object.entries(props)) {
          if (!isLocalizedText(value)) continue;
          entries.push({
            key: `page.${summary.slug}.${String(rawSection.id ?? 'section')}.${name}`,
            namespace: `page.${summary.slug}`,
            en: value.en,
            ar: value.ar,
            status: 'translated' as const,
            updatedAt: summary.draftUpdatedAt,
            updatedBy: null,
          });
        }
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

function isLocalizedText(value: unknown): value is { en: string; ar: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'en' in value &&
    'ar' in value &&
    typeof value.en === 'string' &&
    typeof value.ar === 'string'
  );
}
