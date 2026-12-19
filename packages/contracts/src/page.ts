import { z } from 'zod';
import { ROUTE_SYMBOL } from './data-source';
import { LOCALES, slugSchema, timeSchema } from './primitives';
import { linksOf } from './rich-text';
import { type Section, localizedTextSchema, sectionSchema, widgetSchemas } from './widgets';

/** Version of the page shape itself. Widgets have their own `version`. */
export const PAGE_SCHEMA_VERSION = 1;

/**
 * The validator of a published page for `ETag` / `If-None-Match`. A published version never
 * changes; the schema version is part of it so that a contract change is never answered by 304.
 */
export const pageEtag = (page: { version: number; schemaVersion: number }) =>
  `"v${page.version}.s${page.schemaVersion}"`;

/** Pages that replace a built-in screen have a fixed slug. Any other slug is a custom page. */
export const SYSTEM_PAGE_SLUGS = { home: 'home', stockDetail: 'stock-detail' } as const;

const MAX_SECTIONS = 50;

/** Checked on publish only, so raising one later does not make older apps reject the section. */
const MAX_LENGTH: Record<string, number> = {
  title: 120,
  body: 500,
  ctaLabel: 40,
  markdown: 10_000,
  alt: 250,
};

const contentFields = {
  schemaVersion: z.literal(PAGE_SCHEMA_VERSION),
  slug: slugSchema,
  /** `custom` pages open at `/page/:slug`. */
  kind: z.enum(['home', 'stockDetail', 'custom']),
  title: localizedTextSchema,
};

/** Set by the API when a page is published. */
const releaseFields = {
  /** Counts publishes of this page. */
  version: z.int().positive(),
  publishedAt: timeSchema,
};

const usesRouteSymbol = ({ data }: Section) =>
  data !== null && 'symbol' in data.params && data.params.symbol === ROUTE_SYMBOL;

type Path = (string | number)[];

/** Fields of `input` that the schema ignored, such as a misspelt prop. */
function unknownFields(input: unknown, output: unknown, path: Path = []): Path[] {
  if (typeof input !== 'object' || input === null) return [];
  if (typeof output !== 'object' || output === null) return [];
  const known = new Map(Object.entries(output));
  return Object.entries(input).flatMap(([key, value]) => {
    const here = [...path, Array.isArray(input) ? Number(key) : key];
    if (value === undefined) return [];
    return known.has(key) ? unknownFields(value, known.get(key), here) : [here];
  });
}

const looseContentSchema = z
  .object({ ...contentFields, sections: z.array(sectionSchema).max(MAX_SECTIONS) })
  .superRefine(({ kind, slug, title, sections }, context) => {
    const report = (path: Path, message: string) =>
      context.addIssue({ code: 'custom', path, message });

    const checkLengths = (fields: object, path: Path) => {
      for (const [name, value] of Object.entries(fields)) {
        const max = MAX_LENGTH[name];
        const text = localizedTextSchema.safeParse(value).data;
        if (!max || !text) continue;
        for (const locale of LOCALES) {
          if (text[locale].length > max)
            report([...path, name, locale], `At most ${max} characters`);
        }
      }
    };
    checkLengths({ title }, []);

    const expectedSlug = kind === 'custom' ? null : SYSTEM_PAGE_SLUGS[kind];
    if (expectedSlug && slug !== expectedSlug) report(['slug'], `Must be "${expectedSlug}"`);
    if (!expectedSlug && Object.values<string>(SYSTEM_PAGE_SLUGS).includes(slug)) {
      report(['slug'], `"${slug}" is reserved`);
    }

    const ids = new Set<string>();
    sections.forEach((section, index) => {
      const at = (...path: Path): Path => ['sections', index, ...path];

      if (ids.has(section.id)) report(at('id'), `Section id "${section.id}" is used twice`);
      ids.add(section.id);

      if (kind !== 'stockDetail' && usesRouteSymbol(section)) {
        report(at('data'), `${ROUTE_SYMBOL} only exists on the stock detail page`);
      }

      const label = 'ctaLabel' in section.props ? section.props.ctaLabel : undefined;
      const action = 'onCtaPress' in section.actions ? section.actions.onCtaPress : undefined;
      if (label && !action) report(at('actions', 'onCtaPress'), 'The button has no action');
      if (action && !label) report(at('props', 'ctaLabel'), 'The button has no label');

      checkLengths(section.props, at('props'));
      if ('image' in section.props && section.props.image) {
        checkLengths(section.props.image, at('props', 'image'));
      }
    });
  });
export type PageContent = z.infer<typeof looseContentSchema>;

/** Release checks that depend on server configuration and the current set of published pages. */
export function pageReleaseIssues(
  content: PageContent,
  allowedDomains: readonly string[],
  publishedSlugs: readonly string[],
) {
  const issues: { path: Path; message: string }[] = [];
  const domains = new Set(allowedDomains.map((domain) => domain.toLowerCase()));
  const slugs = new Set(publishedSlugs);
  for (const slug of Object.values(SYSTEM_PAGE_SLUGS)) slugs.add(slug);
  if (content.kind === 'custom') slugs.add(content.slug);
  function checkUrl(url: string, path: Path) {
    // The HTTPS schema rejects credentials and backslashes. Match only a literal DNS name,
    // optionally followed by a port, so encoded or ambiguous host names fail closed.
    const host = /^https:\/\/([a-z0-9.-]+)(?::\d+)?(?:[/?#]|$)/i.exec(url)?.[1]?.toLowerCase();
    if (!host || !domains.has(host))
      issues.push({ path, message: 'External URL domain is not allowed' });
  }
  content.sections.forEach((section, index) => {
    for (const [event, action] of Object.entries(section.actions)) {
      if (action?.type === 'openUrl') checkUrl(action.url, ['sections', index, 'actions', event]);
      if (
        action?.type === 'navigate' &&
        action.route.name === 'page' &&
        !slugs.has(action.route.params.slug)
      )
        issues.push({
          path: ['sections', index, 'actions', event],
          message: `Target page ${action.route.params.slug} is not published`,
        });
    }
    if (section.widget === 'richText')
      for (const locale of LOCALES) {
        for (const url of linksOf(section.props.markdown[locale]))
          checkUrl(url, ['sections', index, 'props', 'markdown', locale]);
      }
  });
  return issues;
}

/** A published page as it crosses the API boundary. The content was already checked on publish. */
export const pageSchema = z.object({
  ...contentFields,
  ...releaseFields,
  sections: z.array(sectionSchema).max(MAX_SECTIONS),
});

/**
 * What the CMS sends to publish a page. Everything must be valid, and fields the schema does not
 * know are errors. Apps read pages with `parsePage` instead.
 */
export const pageContentSchema = z.unknown().transform((input, context): PageContent => {
  const { data, error } = looseContentSchema.safeParse(input);
  const problems = error
    ? error.issues.map(({ path, message }) => ({ path, message }))
    : unknownFields(input, data).map((path) => ({ path, message: 'Unknown field' }));
  for (const { path, message } of problems) {
    context.addIssue({ code: 'custom', path: [...path], message });
  }
  return data ?? z.NEVER;
});

/** A published page, as the API serves it. */
export type Page = PageContent & z.infer<z.ZodObject<typeof releaseFields>>;

export const pageVersionSchema = z.object({
  version: z.int().positive(),
  status: z.enum(['published', 'archived']),
  content: pageContentSchema,
  publishedAt: timeSchema,
  publishedBy: z.uuid(),
  note: z.string().max(500).optional(),
});
export type PageVersion = z.infer<typeof pageVersionSchema>;

export const pageSummarySchema = z.object({
  id: z.uuid(),
  slug: slugSchema,
  kind: contentFields.kind,
  title: localizedTextSchema,
  draftUpdatedAt: timeSchema,
  publishedVersion: z.int().positive().nullable(),
  /** The current draft revision, including unpublished edits. */
  draftVersion: z.int().positive().optional(),
  /** Display name of the editor who last changed the draft. */
  lastEditedBy: z.string().trim().min(1).optional(),
});
export type PageSummary = z.infer<typeof pageSummarySchema>;

export const cmsPageSchema = z.object({
  summary: pageSummarySchema,
  draft: pageContentSchema,
  published: pageSchema.nullable(),
  versions: z.array(pageVersionSchema),
});
export type CmsPage = z.infer<typeof cmsPageSchema>;

export const pageSummariesResponseSchema = z.array(pageSummarySchema);
export const pageVersionsResponseSchema = z.array(pageVersionSchema);

export const pageSlugParamsSchema = z.object({ slug: slugSchema });
export type PageRevision = { draftVersion: number; publishedVersion: number | null };

/** Both versions are needed: publishing the saved draft can leave its draft revision unchanged. */
export const draftRevisionHeaderSchema = z
  .string()
  .regex(/^"[1-9]\d*:(?:0|[1-9]\d*)"$/)
  .transform((value) => {
    const [draftVersion, publishedVersion] = value.slice(1, -1).split(':').map(Number);
    return { draftVersion, publishedVersion: publishedVersion || null };
  })
  .pipe(
    z.object({ draftVersion: z.int().positive(), publishedVersion: z.int().positive().nullable() }),
  )
  .optional();
export const createPageRequestSchema = pageContentSchema;
export const saveDraftRequestSchema = pageContentSchema;
export const publishPageRequestSchema = z
  .object({ note: z.string().trim().min(1).max(500).optional() })
  .strict();
export const rollbackPageRequestSchema = z.object({ version: z.int().positive() }).strict();

export type SectionProblem = 'unknownWidget' | 'unknownVersion' | 'invalid' | 'duplicateId';

/** Apps render supported sections and skip the rest. The CMS preview shows a placeholder. */
export type ReadSection =
  | { supported: true; section: Section }
  | { supported: false; id: string | null; widget: string | null; problem: SectionProblem };

/** An action that was removed. Its section still works; the app should log this. */
export interface DroppedAction {
  sectionId: string;
  event: string;
}

export type ReadPage =
  | {
      status: 'ok';
      page: Omit<Page, 'sections'> & { sections: ReadSection[] };
      droppedActions: DroppedAction[];
    }
  /** Keep the cached or bundled page. `tooNew` means the app needs an update to read it. */
  | { status: 'tooNew' | 'invalid' };

type SectionSchema = z.ZodType<Section> & { shape: { actions: { shape: z.core.$ZodShape } } };
/** Widget schemas by name, then version. */
export type WidgetRegistry = Record<string, Record<number, SectionSchema>>;

const looseObject = z.record(z.string(), z.unknown());
const anyPageSchema = z.object({
  ...contentFields,
  ...releaseFields,
  sections: z.array(z.unknown()),
});

const own = <T>(record: Record<string | number, T>, key: string | number): T | undefined =>
  Object.hasOwn(record, key) ? record[key] : undefined;

function readSection(
  input: unknown,
  kind: Page['kind'],
  registry: WidgetRegistry,
): { read: ReadSection; dropped: string[] } {
  const raw = looseObject.safeParse(input).data ?? {};
  const id = typeof raw.id === 'string' ? raw.id : null;
  const widget = typeof raw.widget === 'string' ? raw.widget : null;
  const unsupported = (problem: SectionProblem) => ({
    read: { supported: false, id, widget, problem } as const,
    dropped: [],
  });

  if (widget === null) return unsupported('invalid');
  const versions = own(registry, widget);
  if (!versions) return unsupported('unknownWidget');
  const schema = typeof raw.version === 'number' ? own(versions, raw.version) : undefined;
  if (!schema) return unsupported('unknownVersion');

  const actions = { ...looseObject.safeParse(raw.actions).data };
  const props = { ...looseObject.safeParse(raw.props).data };
  const dropped = Object.entries(schema.shape.actions.shape)
    .filter(([event, action]) => !z.safeParse(action, actions[event]).success)
    .map(([event]) => event);
  for (const event of dropped) delete actions[event];
  // Without its action the button would do nothing, so it goes too.
  if (dropped.includes('onCtaPress')) delete props.ctaLabel;

  const { data: section } = schema.safeParse({ ...raw, props, actions });
  if (!section || (kind !== 'stockDetail' && usesRouteSymbol(section))) {
    return unsupported('invalid');
  }
  return { read: { supported: true, section }, dropped };
}

/**
 * Reads a page in an app that may be older than the content. Never throws: whatever this version
 * does not understand is marked, and the rest of the page still renders.
 * `registry` is only passed by tests.
 */
export function parsePage(input: unknown, registry: WidgetRegistry = widgetSchemas): ReadPage {
  const version = z.object({ schemaVersion: z.int() }).safeParse(input).data?.schemaVersion;
  if (version !== undefined && version > PAGE_SCHEMA_VERSION) return { status: 'tooNew' };

  const { data: page } = anyPageSchema.safeParse(input);
  if (!page) return { status: 'invalid' };

  const droppedActions: DroppedAction[] = [];
  const ids = new Set<string>();
  const sections = page.sections.map((raw): ReadSection => {
    const { read, dropped } = readSection(raw, page.kind, registry);
    if (!read.supported) return read;
    const { id, widget } = read.section;
    if (ids.has(id)) return { supported: false, id, widget, problem: 'duplicateId' };
    ids.add(id);
    droppedActions.push(...dropped.map((event) => ({ sectionId: id, event })));
    return read;
  });
  return { status: 'ok', page: { ...page, sections }, droppedActions };
}
