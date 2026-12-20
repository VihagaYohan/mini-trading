import {
  actionSchema,
  ITEM_SYMBOL,
  itemActionSchema,
  type Action,
  type DataSource,
  type DroppedAction,
  type Layout,
  type Locale,
  type Page,
  parsePage,
  ROUTE_SYMBOL,
  type Route,
  type Section,
  type WidgetName,
} from '@mini/contracts';

import { isFlagOn, type FeatureFlags } from './flags';

export type PageAudience = 'guests' | 'signedIn';
export type PageFrame = Omit<Page, 'sections'>;

export interface PageRenderContext {
  locale: Locale;
  audience: PageAudience;
  flags?: FeatureFlags | null;
  /** The current app route, used to resolve `$route.symbol` data bindings. */
  route?: Route;
}

export interface PageActionEvent {
  sectionId: string;
  event: string;
  action: Action;
}

export interface PageWidgetContext {
  page: PageFrame;
  section: Section;
  locale: Locale;
  /** Resolved widget data parameters. The widget wrapper owns the network request. */
  dataSource: DataSource | null;
  layout: Layout | undefined;
  /** Resolves an action and emits it only when its binding is usable. */
  trigger(event: string, itemSymbol?: string): boolean;
}

export type PageWidget<TView> = (context: PageWidgetContext) => TView;
export type PageWidgetRegistry<TView> = Partial<Record<WidgetName, PageWidget<TView>>>;

export type PageSkipReason =
  | 'unknownWidget'
  | 'unknownVersion'
  | 'invalid'
  | 'duplicateId'
  | 'notVisible'
  | 'unresolvedDataSource'
  | 'unregisteredWidget'
  | 'renderError';

export interface SkippedPageSection {
  id: string | null;
  widget: string | null;
  reason: PageSkipReason;
}

export interface RenderedPageSection<TView> {
  id: string;
  widget: WidgetName;
  view: TView;
  /** How wide the section is per size class, as the CMS set it. */
  layout: Layout | undefined;
}

export type PageRenderResult<TView> =
  | { status: 'invalid' | 'tooNew' }
  | {
      status: 'ok';
      page: PageFrame;
      sections: readonly RenderedPageSection<TView>[];
      skippedSections: readonly SkippedPageSection[];
      droppedActions: readonly DroppedAction[];
    };

export interface PageRenderOptions {
  onAction?: (event: PageActionEvent) => void;
  onWidgetError?: (error: unknown, section: Section) => void;
}

/**
 * Platform-neutral server-driven page orchestration. Apps provide the widget view registry;
 * widgets remain responsible for fetching and presenting their resolved data source.
 */
export class PageRenderer<TView = unknown> {
  constructor(private readonly widgets: PageWidgetRegistry<TView>) {}

  render(
    input: unknown,
    context: PageRenderContext,
    options: PageRenderOptions = {},
  ): PageRenderResult<TView> {
    const read = parsePage(input);
    if (read.status !== 'ok') return read;

    const { sections: readSections, ...page } = read.page;
    const rendered: RenderedPageSection<TView>[] = [];
    const skipped: SkippedPageSection[] = [];

    for (const readSection of readSections) {
      if (!readSection.supported) {
        skipped.push({
          id: readSection.id,
          widget: readSection.widget,
          reason: readSection.problem,
        });
        continue;
      }
      const { section } = readSection;
      if (!isVisible(section, context)) {
        skipped.push({ id: section.id, widget: section.widget, reason: 'notVisible' });
        continue;
      }
      const dataSource = resolveDataSource(section.data, context.route);
      if (section.data !== null && dataSource === null) {
        skipped.push({ id: section.id, widget: section.widget, reason: 'unresolvedDataSource' });
        continue;
      }
      const widget = this.widgets[section.widget];
      if (!widget) {
        skipped.push({ id: section.id, widget: section.widget, reason: 'unregisteredWidget' });
        continue;
      }

      const trigger = (event: string, itemSymbol?: string) => {
        const action = resolvePageAction(
          (section.actions as Record<string, unknown>)[event],
          itemSymbol,
        );
        if (!action) return false;
        options.onAction?.({ sectionId: section.id, event, action });
        return true;
      };

      try {
        rendered.push({
          id: section.id,
          widget: section.widget,
          layout: section.layout,
          view: widget({
            page,
            section,
            locale: context.locale,
            dataSource,
            layout: section.layout,
            trigger,
          }),
        });
      } catch (error) {
        options.onWidgetError?.(error, section);
        skipped.push({ id: section.id, widget: section.widget, reason: 'renderError' });
      }
    }

    return {
      status: 'ok',
      page,
      sections: rendered,
      skippedSections: skipped,
      droppedActions: read.droppedActions,
    };
  }
}

export function resolveDataSource(source: DataSource | null, route?: Route): DataSource | null {
  if (source === null) return null;
  if (!('symbol' in source.params) || source.params.symbol !== ROUTE_SYMBOL) return source;
  if (route?.name !== 'stock') return null;
  return { ...source, params: { ...source.params, symbol: route.params.symbol } } as DataSource;
}

/** Turns an item-bound CMS action into a safe app action, or drops it without throwing. */
export function resolvePageAction(raw: unknown, itemSymbol?: string): Action | null {
  const parsed = itemActionSchema.safeParse(raw).data ?? actionSchema.safeParse(raw).data;
  if (!parsed) return null;

  if (parsed.type === 'openStock' || parsed.type === 'toggleWatchlist') {
    const symbol = parsed.symbol === ITEM_SYMBOL ? itemSymbol : parsed.symbol;
    if (!symbol) return null;
    return actionSchema.safeParse({ ...parsed, symbol }).data ?? null;
  }
  if (parsed.type === 'navigate' && parsed.route.name === 'stock') {
    const symbol =
      parsed.route.params.symbol === ITEM_SYMBOL ? itemSymbol : parsed.route.params.symbol;
    if (!symbol) return null;
    return (
      actionSchema.safeParse({
        ...parsed,
        route: { ...parsed.route, params: { symbol } },
      }).data ?? null
    );
  }
  return actionSchema.safeParse(parsed).data ?? null;
}

export interface PageActionHandlers {
  navigate(route: Route): void;
  openStock(symbol: string): void;
  toggleWatchlist(symbol: string): void;
  openUrl(url: string): void;
}

export function executePageAction(action: Action, handlers: PageActionHandlers): void {
  switch (action.type) {
    case 'navigate':
      handlers.navigate(action.route);
      break;
    case 'openStock':
      handlers.openStock(action.symbol);
      break;
    case 'toggleWatchlist':
      handlers.toggleWatchlist(action.symbol);
      break;
    case 'openUrl':
      handlers.openUrl(action.url);
      break;
  }
}

function isVisible(section: Section, context: PageRenderContext): boolean {
  const visibility = section.visibility;
  if (!visibility) return true;
  if (visibility.audience && visibility.audience !== context.audience) return false;
  if (visibility.locales && !visibility.locales.includes(context.locale)) return false;
  return !visibility.flag || isFlagOn(context.flags ?? null, visibility.flag);
}
