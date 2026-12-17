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
import { richTextSchema } from './rich-text';
import { httpsUrlSchema, localeSchema } from './primitives';

const notBlank = z.string().regex(/\S/, 'Text is missing');

/** Content in both languages. Both are required, so a page cannot be published half translated. */
export const localizedTextSchema = z.object({ en: notBlank, ar: notBlank });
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
const image = z.object({ url: httpsUrlSchema, alt: localizedTextSchema });
const listEvents = {
  onItemPress: itemActionSchema.optional(),
  onPricePress: itemActionSchema.optional(),
};

const section = <
  W extends string,
  V extends number,
  P extends z.core.$ZodShape,
  D extends z.ZodType,
  E extends z.core.$ZodShape,
>(
  widget: W,
  version: V,
  { props, data, events }: { props: P; data: D; events: E },
) =>
  z.object({
    /** Unique in its page and stable between versions, so apps can keep state and animate. */
    id: z.string().min(1).max(64),
    widget: z.literal(widget),
    /** Raise it when an older app would show the section wrongly. New optional props do not count. */
    version: z.literal(version),
    props: z.object(props),
    data,
    actions: z.object(events),
    visibility: visibilitySchema.optional(),
    layout: layoutSchema.optional(),
  });

/**
 * Every widget a page can use, by name and version. The CMS builds its forms from the newest one.
 * To add version 2: put `2: section('heroBanner', 2, …)` beside version 1, and in `sectionSchema`
 * replace `heroBanner[1]` with `z.discriminatedUnion('version', [heroBanner[1], heroBanner[2]])`.
 */
export const widgetSchemas = {
  heroBanner: {
    1: section('heroBanner', 1, {
      props: {
        title: text,
        body: text.optional(),
        image: image.optional(),
        ctaLabel: text.optional(),
      },
      data: noData,
      events: { onCtaPress: actionSchema.optional() },
    }),
  },
  promoCard: {
    1: section('promoCard', 1, {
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
  },
  richText: {
    1: section('richText', 1, {
      props: { markdown: z.object({ en: richTextSchema, ar: richTextSchema }) },
      data: noData,
      events: {},
    }),
  },
  sectionHeader: {
    1: section('sectionHeader', 1, {
      props: { title: text, ctaLabel: text.optional() },
      data: noData,
      events: { onCtaPress: actionSchema.optional() },
    }),
  },
  divider: { 1: section('divider', 1, { props: {}, data: noData, events: {} }) },
  spacer: {
    1: section('spacer', 1, {
      props: { size: z.enum(['sm', 'md', 'lg']) },
      data: noData,
      events: {},
    }),
  },
  stockCarousel: {
    1: section('stockCarousel', 1, {
      props: { title: text.optional() },
      data: z.discriminatedUnion('source', [
        topMoversSource,
        featuredStocksSource,
        watchlistSource,
      ]),
      events: listEvents,
    }),
  },
  marketMovers: {
    1: section('marketMovers', 1, {
      props: { title: text.optional() },
      data: topMoversSource,
      events: listEvents,
    }),
  },
  watchlistSummary: {
    1: section('watchlistSummary', 1, {
      props: { title: text.optional() },
      data: watchlistSource,
      events: listEvents,
    }),
  },
  marketSummary: {
    1: section('marketSummary', 1, {
      props: { title: text.optional() },
      data: marketSummarySource,
      events: { onPress: actionSchema.optional() },
    }),
  },
  stockHeader: { 1: section('stockHeader', 1, { props: {}, data: stockQuoteSource, events: {} }) },
  keyStats: {
    1: section('keyStats', 1, {
      props: { title: text.optional() },
      data: stockQuoteSource,
      events: {},
    }),
  },
  priceChart: { 1: section('priceChart', 1, { props: {}, data: stockHistorySource, events: {} }) },
};
export type WidgetName = keyof typeof widgetSchemas;

export const sectionSchema = z.discriminatedUnion('widget', [
  widgetSchemas.heroBanner[1],
  widgetSchemas.promoCard[1],
  widgetSchemas.richText[1],
  widgetSchemas.sectionHeader[1],
  widgetSchemas.divider[1],
  widgetSchemas.spacer[1],
  widgetSchemas.stockCarousel[1],
  widgetSchemas.marketMovers[1],
  widgetSchemas.watchlistSummary[1],
  widgetSchemas.marketSummary[1],
  widgetSchemas.stockHeader[1],
  widgetSchemas.keyStats[1],
  widgetSchemas.priceChart[1],
]);
export type Section = z.infer<typeof sectionSchema>;
/** `SectionOf<'heroBanner'>`: the section type a widget component receives. */
export type SectionOf<W extends WidgetName> = Extract<Section, { widget: W }>;
