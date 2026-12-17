import { z } from 'zod';
import { ROUTE_SYMBOL } from './data-source';
import { slugSchema, timeSchema } from './primitives';
import { type Section, localizedTextSchema, sectionSchema, widgetSchemas } from './widgets';

/** Version of the page shape itself. Widgets have their own `version`. */
export const PAGE_SCHEMA_VERSION = 1;

const MAX_SECTIONS = 50;

const pageFields = {
  schemaVersion: z.literal(PAGE_SCHEMA_VERSION),
  slug: slugSchema,
  /** `home` and `stockDetail` replace a built-in screen; `custom` opens at `/page/:slug`. */
  kind: z.enum(['home', 'stockDetail', 'custom']),
  title: localizedTextSchema,
  /** Counts publishes of this page. */
  version: z.int().positive(),
  publishedAt: timeSchema,
};

const usesRouteSymbol = ({ data }: Section) =>
  data !== null && 'symbol' in data.params && data.params.symbol === ROUTE_SYMBOL;

/** What the API accepts on publish: everything must be valid. Apps read with `parsePage`. */
export const pageSchema = z
  .object({ ...pageFields, sections: z.array(sectionSchema).max(MAX_SECTIONS) })
  .superRefine(({ kind, sections }, context) => {
    const ids = new Set<string>();
    sections.forEach((section, index) => {
      const report = (path: string[], message: string) =>
        context.addIssue({ code: 'custom', path: ['sections', index, ...path], message });

      if (ids.has(section.id)) report(['id'], `Section id "${section.id}" is used twice`);
      ids.add(section.id);

      if (kind !== 'stockDetail' && usesRouteSymbol(section)) {
        report(['data'], `${ROUTE_SYMBOL} only exists on the stock detail page`);
      }

      const label = 'ctaLabel' in section.props ? section.props.ctaLabel : undefined;
      const action = 'onCtaPress' in section.actions ? section.actions.onCtaPress : undefined;
      if (label && !action) report(['actions', 'onCtaPress'], 'The button has no action');
      if (action && !label) report(['props', 'ctaLabel'], 'The button has no label');
    });
  });
export type Page = z.infer<typeof pageSchema>;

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

const looseObject = z.record(z.string(), z.unknown());
const anyPageSchema = z.object({ ...pageFields, sections: z.array(z.unknown()) });

const isWidgetName = (name: string): name is keyof typeof widgetSchemas =>
  Object.hasOwn(widgetSchemas, name);

function readSection(input: unknown, kind: Page['kind'], droppedActions: DroppedAction[]) {
  const raw = looseObject.safeParse(input).data ?? {};
  const id = typeof raw.id === 'string' ? raw.id : null;
  const widget = typeof raw.widget === 'string' ? raw.widget : null;
  const unsupported = (problem: SectionProblem): ReadSection => ({
    supported: false,
    id,
    widget,
    problem,
  });

  if (widget === null) return unsupported('invalid');
  if (!isWidgetName(widget)) return unsupported('unknownWidget');
  const schema = widgetSchemas[widget];
  if (!schema.shape.version.safeParse(raw.version).success) return unsupported('unknownVersion');

  const actions = { ...looseObject.safeParse(raw.actions).data };
  const dropped: string[] = [];
  for (const [event, actionSchema] of Object.entries(schema.shape.actions.shape)) {
    if (!actionSchema.safeParse(actions[event]).success) {
      delete actions[event];
      dropped.push(event);
    }
  }

  const { data: section } = sectionSchema.safeParse({ ...raw, actions });
  if (!section || (kind !== 'stockDetail' && usesRouteSymbol(section))) {
    return unsupported('invalid');
  }
  droppedActions.push(...dropped.map((event) => ({ sectionId: section.id, event })));
  return { supported: true, section } satisfies ReadSection;
}

/**
 * Reads a page in an app that may be older than the content. Never throws: whatever this version
 * does not understand is marked, and the rest of the page still renders.
 */
export function parsePage(input: unknown): ReadPage {
  const version = z.object({ schemaVersion: z.int() }).safeParse(input).data?.schemaVersion;
  if (version !== undefined && version > PAGE_SCHEMA_VERSION) return { status: 'tooNew' };

  const { data: page } = anyPageSchema.safeParse(input);
  if (!page) return { status: 'invalid' };

  const droppedActions: DroppedAction[] = [];
  const ids = new Set<string>();
  const sections = page.sections.map((raw): ReadSection => {
    const read = readSection(raw, page.kind, droppedActions);
    if (!read.supported) return read;
    const { id, widget } = read.section;
    if (ids.has(id)) return { supported: false, id, widget, problem: 'duplicateId' };
    ids.add(id);
    return read;
  });
  return { status: 'ok', page: { ...page, sections }, droppedActions };
}
