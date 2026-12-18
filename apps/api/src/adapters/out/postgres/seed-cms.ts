import { pageContentSchema, type PageContent } from '@mini/contracts';
import { eq } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { appUser, cmsPage, cmsPageVersion } from './schema';

type Database = PostgresJsDatabase;

const DEMO_ACTOR = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'demo-seed@minitrade.local',
  name: 'Mini Trade demo seed',
};

const SEEDED_AT = Date.UTC(2026, 11, 18, 12);

const text = (en: string, ar: string) => ({ en, ar });

export const CMS_SEED_PAGES: readonly { id: string; content: PageContent; note: string }[] = [
  {
    id: '22222222-2222-4222-8222-222222222222',
    note: 'Initial Mini Trade demo Home page',
    content: {
      schemaVersion: 1,
      slug: 'home',
      kind: 'home',
      title: text('Discover investing', 'اكتشف الاستثمار'),
      sections: [
        {
          id: 'welcome',
          widget: 'heroBanner',
          version: 1,
          props: {
            title: text('Build your portfolio', 'ابنِ محفظتك'),
            body: text(
              'Explore simulated markets and learn as you invest.',
              'استكشف الأسواق الافتراضية وتعلم أثناء الاستثمار.',
            ),
            ctaLabel: text('View markets', 'عرض الأسواق'),
          },
          data: null,
          actions: { onCtaPress: { type: 'navigate', route: { name: 'markets' } } },
        },
        {
          id: 'market-overview',
          widget: 'marketSummary',
          version: 1,
          props: { title: text('Market overview', 'نظرة عامة على السوق') },
          data: { source: 'marketSummary', params: {} },
          actions: { onPress: { type: 'navigate', route: { name: 'markets' } } },
        },
        {
          id: 'top-movers',
          widget: 'marketMovers',
          version: 1,
          props: { title: text('Top movers', 'الأكثر تحركاً') },
          data: { source: 'topMovers', params: { limit: 5, direction: 'gainers' } },
          actions: { onItemPress: { type: 'openStock', symbol: '$item.symbol' } },
        },
        {
          id: 'learn-more',
          widget: 'promoCard',
          version: 1,
          props: {
            title: text('Investing basics', 'أساسيات الاستثمار'),
            body: text(
              'Understand the basics before making your first decision.',
              'افهم الأساسيات قبل اتخاذ قرارك الأول.',
            ),
            ctaLabel: text('Browse markets', 'تصفح الأسواق'),
            tone: 'brand',
          },
          data: null,
          actions: { onCtaPress: { type: 'navigate', route: { name: 'markets' } } },
        },
        {
          id: 'home-note',
          widget: 'richText',
          version: 1,
          props: {
            markdown: text(
              '**Mini Trade** uses simulated prices for this take-home exercise.',
              '**ميني تريد** يستخدم أسعاراً افتراضية لهذا التمرين.',
            ),
          },
          data: null,
          actions: {},
        },
      ],
    },
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    note: 'Initial Mini Trade demo Stock Detail page',
    content: {
      schemaVersion: 1,
      slug: 'stock-detail',
      kind: 'stockDetail',
      title: text('Stock details', 'تفاصيل السهم'),
      sections: [
        {
          id: 'stock-header',
          widget: 'stockHeader',
          version: 1,
          props: {},
          data: { source: 'stockQuote', params: { symbol: '$route.symbol' } },
          actions: {},
        },
        {
          id: 'key-stats',
          widget: 'keyStats',
          version: 1,
          props: { title: text('Key statistics', 'الإحصاءات الرئيسية') },
          data: { source: 'stockQuote', params: { symbol: '$route.symbol' } },
          actions: {},
        },
        {
          id: 'price-chart',
          widget: 'priceChart',
          version: 1,
          props: {},
          data: { source: 'stockHistory', params: { symbol: '$route.symbol', range: '1D' } },
          actions: {},
        },
      ],
    },
  },
  {
    id: '44444444-4444-4444-8444-444444444444',
    note: 'Initial Mini Trade demo custom page',
    content: {
      schemaVersion: 1,
      slug: 'investing-basics',
      kind: 'custom',
      title: text('Investing basics', 'أساسيات الاستثمار'),
      sections: [
        {
          id: 'basics-hero',
          widget: 'heroBanner',
          version: 1,
          props: {
            title: text('Start with the basics', 'ابدأ بالأساسيات'),
            body: text(
              'Learn what a market, stock, and watchlist are before you begin.',
              'تعرف على السوق والسهم وقائمة المتابعة قبل أن تبدأ.',
            ),
          },
          data: null,
          actions: {},
        },
        {
          id: 'basics-copy',
          widget: 'richText',
          version: 1,
          props: {
            markdown: text(
              'A watchlist helps you follow companies without placing an order. Prices in Mini Trade are simulated so you can explore the experience safely.',
              'تساعدك قائمة المتابعة على متابعة الشركات دون تنفيذ أمر. الأسعار في ميني تريد افتراضية لتستكشف التجربة بأمان.',
            ),
          },
          data: null,
          actions: {},
        },
      ],
    },
  },
];

/** Seeds demo pages once and never overwrites content edited through the CMS. */
export async function seedCmsPages(db: Database): Promise<void> {
  await db.insert(appUser).values(DEMO_ACTOR).onConflictDoNothing({ target: appUser.id });

  for (const seed of CMS_SEED_PAGES) {
    const [existing] = await db
      .select({ id: cmsPage.id })
      .from(cmsPage)
      .where(eq(cmsPage.slug, seed.content.slug));
    if (existing) continue;

    const content = pageContentSchema.parse(seed.content);
    await db.transaction(async (tx) => {
      const [page] = await tx
        .insert(cmsPage)
        .values({
          id: seed.id,
          slug: content.slug,
          kind: content.kind,
          titleEn: content.title.en,
          titleAr: content.title.ar,
          draftContent: content,
          draftUpdatedAt: SEEDED_AT,
          draftUpdatedBy: DEMO_ACTOR.id,
          publishedVersion: 1,
        })
        .returning({ id: cmsPage.id });
      if (!page) throw new Error(`Could not seed CMS page ${content.slug}`);

      await tx.insert(cmsPageVersion).values({
        pageId: page.id,
        version: 1,
        content,
        status: 'published',
        note: seed.note,
        publishedBy: DEMO_ACTOR.id,
        publishedAt: SEEDED_AT,
      });
    });
  }
}
