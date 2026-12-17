import { z } from 'zod';
import { actionSchema, itemActionSchema } from './actions';
import {
  featuredStocksSource,
  marketSummarySource,
  stockHistorySource,
  stockQuoteSource,
  topMoversSource,
  watchlistSource,
} from './data-source';
import { localeSchema } from './primitives';

/** Content in both languages. Both are required, so a page cannot be published half translated. */
export const localizedTextSchema = z.object({ en: z.string().min(1), ar: z.string().min(1) });
export type LocalizedText = z.infer<typeof localizedTextSchema>;

/**
 * Strict on purpose: an app that does not know a newer rule must hide the section, not show it to
 * everyone.
 */
export const visibilitySchema = z.strictObject({
  /** Everyone when omitted. */
  audience: z.enum(['guests', 'signedIn']).optional(),
  locales: z.array(localeSchema).min(1).optional(),
  /** PostHog feature flag key that must be on. */
  flag: z.string().min(1).optional(),
});
export type Visibility = z.infer<typeof visibilitySchema>;

const sizeClassLayoutSchema = z
  .object({
    hidden: z.boolean(),
    width: z.enum(['full', 'half', 'third']),
    /** For lists of cards. A horizontal scroller when omitted. */
    columns: z.int().min(1).max(4),
  })
  .partial();

/** Per size class. The widget's own default applies to whatever is omitted. */
export const layoutSchema = z
  .object({
    compact: sizeClassLayoutSchema,
    medium: sizeClassLayoutSchema,
    expanded: sizeClassLayoutSchema,
  })
  .partial();
export type Layout = z.infer<typeof layoutSchema>;

const text = localizedTextSchema;
const noData = z.null();
const image = z.object({ url: z.url({ protocol: /^https$/ }), alt: localizedTextSchema });
const listEvents = {
  onItemPress: itemActionSchema.optional(),
  onPricePress: itemActionSchema.optional(),
};

const section = <
  W extends string,
  P extends z.core.$ZodShape,
  D extends z.ZodType,
  E extends z.core.$ZodShape,
>(
  widget: W,
  { props, data, events }: { props: P; data: D; events: E },
) =>
  z.object({
    /** Unique in its page and stable between versions, so apps can keep state and animate. */
    id: z.string().min(1).max(64),
    widget: z.literal(widget),
    /** Raise it when an older app would show the section wrongly. New optional props do not count. */
    version: z.literal(1),
    props: z.object(props),
    data,
    actions: z.object(events),
    visibility: visibilitySchema.optional(),
    layout: layoutSchema.optional(),
  });

/** Every widget a page can use. The CMS builds its forms from these schemas. */
export const widgetSchemas = {
  heroBanner: section('heroBanner', {
    props: {
      title: text,
      body: text.optional(),
      image: image.optional(),
      ctaLabel: text.optional(),
    },
    data: noData,
    events: { onCtaPress: actionSchema.optional() },
  }),
  promoCard: section('promoCard', {
    props: {
      title: text,
      body: text.optional(),
      image: image.optional(),
      ctaLabel: text.optional(),
      tone: z.enum(['neutral', 'brand', 'accent']),
    },
    data: noData,
    events: { onPress: actionSchema.optional(), onCtaPress: actionSchema.optional() },
  }),
  richText: section('richText', {
    /** Markdown, limited to paragraphs, bold and links. Renderers must not allow HTML. */
    props: { markdown: text },
    data: noData,
    events: {},
  }),
  sectionHeader: section('sectionHeader', {
    props: { title: text, ctaLabel: text.optional() },
    data: noData,
    events: { onCtaPress: actionSchema.optional() },
  }),
  divider: section('divider', { props: {}, data: noData, events: {} }),
  spacer: section('spacer', {
    props: { size: z.enum(['sm', 'md', 'lg']) },
    data: noData,
    events: {},
  }),
  stockCarousel: section('stockCarousel', {
    props: { title: text.optional() },
    data: z.discriminatedUnion('source', [topMoversSource, featuredStocksSource, watchlistSource]),
    events: listEvents,
  }),
  marketMovers: section('marketMovers', {
    props: { title: text.optional() },
    data: topMoversSource,
    events: listEvents,
  }),
  watchlistSummary: section('watchlistSummary', {
    props: { title: text.optional() },
    data: watchlistSource,
    events: listEvents,
  }),
  marketSummary: section('marketSummary', {
    props: { title: text.optional() },
    data: marketSummarySource,
    events: { onPress: actionSchema.optional() },
  }),
  stockHeader: section('stockHeader', { props: {}, data: stockQuoteSource, events: {} }),
  keyStats: section('keyStats', {
    props: { title: text.optional() },
    data: stockQuoteSource,
    events: {},
  }),
  priceChart: section('priceChart', { props: {}, data: stockHistorySource, events: {} }),
};
export type WidgetName = keyof typeof widgetSchemas;

export const sectionSchema = z.discriminatedUnion('widget', [
  widgetSchemas.heroBanner,
  widgetSchemas.promoCard,
  widgetSchemas.richText,
  widgetSchemas.sectionHeader,
  widgetSchemas.divider,
  widgetSchemas.spacer,
  widgetSchemas.stockCarousel,
  widgetSchemas.marketMovers,
  widgetSchemas.watchlistSummary,
  widgetSchemas.marketSummary,
  widgetSchemas.stockHeader,
  widgetSchemas.keyStats,
  widgetSchemas.priceChart,
]);
export type Section = z.infer<typeof sectionSchema>;
/** `SectionOf<'heroBanner'>`: the section type a widget component receives. */
export type SectionOf<W extends WidgetName> = Extract<Section, { widget: W }>;
