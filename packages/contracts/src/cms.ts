import { z } from 'zod';
import { localeSchema, slugSchema, timeSchema } from './primitives';
import { pageContentSchema } from './page';
import { widgetSchemas, type WidgetName } from './widgets';

export const cmsWidgetDefinitionSchema = z.object({
  name: z.string().min(1),
  version: z.int().positive(),
  description: z.string().min(1),
  supportedApps: z.array(z.enum(['web', 'mobile'])).min(1),
});
export type CmsWidgetDefinition = z.infer<typeof cmsWidgetDefinitionSchema>;

export const cmsWidgetRegistryResponseSchema = z.array(cmsWidgetDefinitionSchema);

export const cmsTranslationEntrySchema = z.object({
  key: z.string().min(1),
  namespace: z.string().min(1),
  /** Stable link back to the page editor; the catalogue is intentionally read-only. */
  pageSlug: slugSchema,
  sectionId: z.string().min(1).nullable(),
  fieldPath: z.string().min(1),
  en: z.string(),
  ar: z.string(),
  status: z.enum(['translated', 'missing', 'changed']),
  updatedAt: timeSchema,
  updatedBy: z.string().email().nullable(),
});
export type CmsTranslationEntry = z.infer<typeof cmsTranslationEntrySchema>;

export const cmsTranslationsResponseSchema = z.object({
  entries: z.array(cmsTranslationEntrySchema),
  locale: localeSchema,
});
export type CmsTranslationsResponse = z.infer<typeof cmsTranslationsResponseSchema>;

export const cmsActivityEventSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['created', 'draft_saved', 'published', 'rolled_back']),
  pageSlug: z.string().min(1),
  actor: z.string().email().nullable(),
  at: timeSchema,
  summary: z.string().min(1),
  // Optional for older API deployments that only expose the legacy summary.
  actorId: z.uuid().optional(),
  actorName: z.string().min(1).nullable().optional(),
  pageTitle: z.string().min(1).optional(),
  version: z.int().positive().optional(),
  releaseNote: z.string().nullable().optional(),
});
export type CmsActivityEvent = z.infer<typeof cmsActivityEventSchema>;

export const cmsActivityResponseSchema = z.array(cmsActivityEventSchema);

export const CMS_CONNECTED_SERVICES = ['PostHog', 'Web preview', 'Mobile preview'] as const;

/** Links are opened by Studio; these destinations must be ordinary HTTP(S) URLs without credentials. */
export const cmsServiceLinkSchema = z
  .url({ protocol: /^https?$/ })
  .regex(/^https?:\/\/[^\s\\/?#@]+(?:[/?#][^\s\\]*)?$/i, 'Expected a plain HTTP(S) URL');

export const cmsSettingsSchema = z.object({
  environment: z.enum(['development', 'test', 'production']),
  adminEmails: z.array(z.string().email()),
  allowedExternalDomains: z.array(z.string().min(1)),
  connectedServices: z.array(
    z.object({
      name: z.string().min(1),
      status: z.enum(['configured', 'not_configured']),
      href: z.string().url().nullable(),
    }),
  ),
});
export type CmsSettings = z.infer<typeof cmsSettingsSchema>;

export const cmsNavigationItemSchema = z.object({
  name: z.string().min(1),
  path: z.string().min(1),
  source: z.enum(['system', 'custom']),
  status: z.enum(['published', 'draft']),
  // New metadata is optional during an independent CMS/API deployment.
  parameters: z.array(z.string().min(1)).optional(),
  description: z.string().min(1).optional(),
  minimumVersion: z
    .string()
    .regex(/^\d+\.\d+\.\d+$/)
    .optional(),
  whereUsed: z.array(z.string().min(1)).optional(),
});
export type CmsNavigationItem = z.infer<typeof cmsNavigationItemSchema>;

export const cmsNavigationResponseSchema = z.array(cmsNavigationItemSchema);

export const cmsPreviewResponseSchema = z.object({
  content: pageContentSchema,
  source: z.enum(['draft', 'published']),
  generatedAt: timeSchema,
});
export type CmsPreviewResponse = z.infer<typeof cmsPreviewResponseSchema>;

/** The registry is generated from the same schemas used by PageRenderer. */
const widgetDescriptions: readonly [WidgetName, string][] = [
  ['heroBanner', 'Primary message with optional image and call to action.'],
  ['promoCard', 'Compact promotional card with a configurable tone.'],
  ['richText', 'Localised markdown content.'],
  ['sectionHeader', 'Heading and optional link for a section.'],
  ['divider', 'Visual separation between sections.'],
  ['spacer', 'Controlled vertical space.'],
  ['stockCarousel', 'A list backed by a registered market data source.'],
  ['marketMovers', 'Top gaining or losing instruments.'],
  ['watchlistSummary', 'The signed-in user’s watchlist.'],
  ['marketSummary', 'Broad market summary data.'],
  ['stockHeader', 'Header for a stock detail page.'],
  ['keyStats', 'Key statistics for a stock.'],
  ['priceChart', 'Historical price chart for a stock.'],
];

export const CMS_WIDGETS: readonly CmsWidgetDefinition[] = widgetDescriptions.map(
  ([name, description]) => ({
    name,
    version: Math.max(...Object.keys(widgetSchemas[name as WidgetName]).map(Number)),
    description,
    supportedApps: ['web', 'mobile'],
  }),
);
