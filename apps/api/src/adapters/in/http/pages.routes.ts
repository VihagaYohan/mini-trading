import {
  cmsPageSchema,
  createPageRequestSchema,
  draftRevisionHeaderSchema,
  pageEtag,
  pageSchema,
  pageSlugParamsSchema,
  pageSummariesResponseSchema,
  pageVersionsResponseSchema,
  publishPageRequestSchema,
  rollbackPageRequestSchema,
  saveDraftRequestSchema,
  type PageContent,
} from '@mini/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import {
  ForbiddenError,
  PageNotFoundError,
  UnauthenticatedError,
} from '../../../application/errors';
import type { Clock } from '../../../application/ports/clock';
import type { AdminSessionVerifier } from '../../../application/ports/watchlist';
import type { Pages } from '../../../application/pages';
import { parseInput, ValidationError } from './errors';

const bearer = (request: FastifyRequest) =>
  /^Bearer +([^\s,]+)$/i.exec(request.headers.authorization ?? '')?.[1];

export function registerPageRoutes(
  app: FastifyInstance,
  pages: Pages,
  sessions: AdminSessionVerifier,
  adminEmails: readonly string[],
  clock: Clock,
): void {
  async function admin(request: FastifyRequest) {
    const token = bearer(request);
    if (!token || !(await sessions.verifyAccessToken(token))) throw new UnauthenticatedError();
    const id = await sessions.verifyAdminAccessToken(token, adminEmails);
    if (!id) throw new ForbiddenError();
    return id;
  }

  app.get('/pages/:slug', async (request, reply) => {
    const { slug } = parseInput(pageSlugParamsSchema, request.params);
    const page = await pages.get(slug);
    if (!page?.published) throw new PageNotFoundError();
    // Apps send the tag back and get an empty 304 on a slow network instead of the page again.
    const etag = pageEtag(page.published);
    reply.header('etag', etag).header('cache-control', 'no-cache');
    if (matchesEtag(request.headers['if-none-match'], etag)) return reply.code(304).send();
    return pageSchema.parse(page.published);
  });

  app.get('/cms/pages', async (request) => {
    await admin(request);
    return pageSummariesResponseSchema.parse(await pages.list());
  });

  app.post('/cms/pages', async (request, reply) => {
    const actor = await admin(request);
    const content = parseInput(createPageRequestSchema, request.body) as PageContent;
    const page = await pages.create(content, actor, clock.now());
    return reply.code(201).send(cmsPageSchema.parse(page));
  });

  app.get('/cms/pages/:slug', async (request) => {
    await admin(request);
    const { slug } = parseInput(pageSlugParamsSchema, request.params);
    const page = await pages.get(slug);
    if (!page) throw new PageNotFoundError();
    return cmsPageSchema.parse(page);
  });

  app.put('/cms/pages/:slug/draft', async (request) => {
    const actor = await admin(request);
    const { slug } = parseInput(pageSlugParamsSchema, request.params);
    const content = parseInput(saveDraftRequestSchema, request.body) as PageContent;
    if (content.slug !== slug) {
      throw new ValidationError([{ path: 'slug', message: 'Must match the URL slug' }]);
    }
    const revision = parseInput(draftRevisionHeaderSchema, request.headers['if-match']);
    return cmsPageSchema.parse(await pages.saveDraft(slug, content, actor, clock.now(), revision));
  });

  app.post('/cms/pages/:slug/publish', async (request) => {
    const actor = await admin(request);
    const { slug } = parseInput(pageSlugParamsSchema, request.params);
    const { note } = parseInput(publishPageRequestSchema, request.body ?? {});
    const revision = parseInput(draftRevisionHeaderSchema, request.headers['if-match']);
    return cmsPageSchema.parse(await pages.publish(slug, note, actor, clock.now(), revision));
  });

  app.get('/cms/pages/:slug/versions', async (request) => {
    await admin(request);
    const { slug } = parseInput(pageSlugParamsSchema, request.params);
    return pageVersionsResponseSchema.parse(await pages.versions(slug));
  });

  app.post('/cms/pages/:slug/rollback', async (request) => {
    const actor = await admin(request);
    const { slug } = parseInput(pageSlugParamsSchema, request.params);
    const { version } = parseInput(rollbackPageRequestSchema, request.body);
    const revision = parseInput(draftRevisionHeaderSchema, request.headers['if-match']);
    return cmsPageSchema.parse(await pages.rollback(slug, version, actor, clock.now(), revision));
  });
}

/** `If-None-Match` may list several tags, or `*`. Weak tags compare equal to strong ones here. */
function matchesEtag(header: string | undefined, etag: string): boolean {
  if (!header) return false;
  return header
    .split(',')
    .map((tag) => tag.trim().replace(/^W\//, ''))
    .some((tag) => tag === '*' || tag === etag);
}
