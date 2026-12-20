import { pageContentSchema, type PageContent } from '@mini/contracts';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { appUser, cmsPage, cmsPageVersion } from './schema';

type Database = PostgresJsDatabase;

const MAYA_ALI = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'maya.ali@minitrade.local',
  name: 'Maya Ali',
};
const OMAR_R = {
  id: '55555555-5555-4555-8555-555555555555',
  email: 'omar.r@minitrade.local',
  name: 'Omar R.',
};
const LINA_S = {
  id: '66666666-6666-4666-8666-666666666666',
  email: 'lina.s@minitrade.local',
  name: 'Lina S.',
};
const SEEDED_ACTORS = [MAYA_ALI, OMAR_R, LINA_S] as const;

const SEEDED_AT = Date.UTC(2026, 11, 18, 12);

const text = (en: string, ar: string) => ({ en, ar });

export const CMS_SEED_PAGES: readonly {
  id: string;
  content: PageContent;
  note: string;
  editorId: string;
  draftVersion: number;
  publishedVersion: number;
}[] = [
  {
    id: '22222222-2222-4222-8222-222222222222',
    note: 'Initial Mini Trade demo Home page',
    editorId: MAYA_ALI.id,
    draftVersion: 6,
    publishedVersion: 5,
    content: {
      schemaVersion: 1,
      slug: 'home',
      kind: 'home',
      title: text('Home', 'الرئيسية'),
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
    editorId: OMAR_R.id,
    draftVersion: 4,
    publishedVersion: 4,
    content: {
      schemaVersion: 1,
      slug: 'stock-detail',
      kind: 'stockDetail',
      title: text('Stock detail', 'تفاصيل السهم'),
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
    editorId: MAYA_ALI.id,
    draftVersion: 3,
    publishedVersion: 3,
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
  {
    id: '77777777-7777-4777-8777-777777777777',
    note: 'Initial Mini Trade demo Market Outlook page',
    editorId: LINA_S.id,
    draftVersion: 2,
    publishedVersion: 1,
    content: {
      schemaVersion: 1,
      slug: 'market-outlook',
      kind: 'custom',
      title: text('Market outlook', 'نظرة عامة على السوق'),
      sections: [
        {
          id: 'outlook-hero',
          widget: 'heroBanner',
          version: 1,
          props: {
            title: text('Understand the market', 'افهم السوق'),
            body: text(
              'Follow market themes and build your investing knowledge.',
              'تابع اتجاهات السوق وطوّر معرفتك الاستثمارية.',
            ),
          },
          data: null,
          actions: {},
        },
      ],
    },
  },
  {
    id: '88888888-8888-4888-8888-888888888888',
    note: 'Initial Mini Trade demo About Us page',
    editorId: OMAR_R.id,
    draftVersion: 1,
    publishedVersion: 1,
    content: {
      schemaVersion: 1,
      slug: 'about-us',
      kind: 'custom',
      title: text('About us', 'من نحن'),
      sections: [
        {
          id: 'about-copy',
          widget: 'richText',
          version: 1,
          props: {
            markdown: text(
              'Mini Trade makes it easy to explore investing with simulated markets.',
              'تجعل ميني تريد استكشاف الاستثمار سهلاً من خلال أسواق افتراضية.',
            ),
          },
          data: null,
          actions: {},
        },
      ],
    },
  },
  {
    id: '99999999-9999-4999-8999-999999999999',
    note: 'Initial Mini Trade Privacy policy page',
    editorId: OMAR_R.id,
    draftVersion: 1,
    publishedVersion: 1,
    content: {
      schemaVersion: 1,
      slug: 'privacy-policy',
      kind: 'custom',
      title: text('Privacy policy', 'سياسة الخصوصية'),
      sections: [
        {
          id: 'privacy-policy-copy',
          widget: 'richText',
          version: 1,
          props: {
            markdown: text(
              'Mini Trade is a demo. Your watchlist stays on this device; when you sign in, it is saved to your account so it follows you. We do not sell data or show ads.',
              'ميني تريد تطبيق تجريبي. تبقى قائمة المتابعة على هذا الجهاز، وعند تسجيل الدخول تُحفظ في حسابك لتنتقل معك. لا نبيع البيانات ولا نعرض إعلانات.',
            ),
          },
          data: null,
          actions: {},
        },
      ],
    },
  },
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    note: 'Initial Mini Trade Terms of use page',
    editorId: OMAR_R.id,
    draftVersion: 1,
    publishedVersion: 1,
    content: {
      schemaVersion: 1,
      slug: 'terms-of-use',
      kind: 'custom',
      title: text('Terms of use', 'شروط الاستخدام'),
      sections: [
        {
          id: 'terms-of-use-copy',
          widget: 'richText',
          version: 1,
          props: {
            markdown: text(
              'Prices in Mini Trade are simulated and are not investment advice. The app is a take-home project and is not an official Sarwa product.',
              'الأسعار في ميني تريد افتراضية وليست نصيحة استثمارية. التطبيق مشروع تقييم وليس منتجًا رسميًا من صروة.',
            ),
          },
          data: null,
          actions: {},
        },
      ],
    },
  },
  {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    note: 'Initial Mini Trade Open-source licences page',
    editorId: OMAR_R.id,
    draftVersion: 1,
    publishedVersion: 1,
    content: {
      schemaVersion: 1,
      slug: 'open-source-licences',
      kind: 'custom',
      title: text('Open-source licences', 'تراخيص البرمجيات المفتوحة'),
      sections: [
        {
          id: 'open-source-licences-copy',
          widget: 'richText',
          version: 1,
          props: {
            markdown: text(
              'Mini Trade is built with open-source software, including React, React Native, Expo, TanStack Query, Redux Toolkit, Fastify, zod and Lucide icons. Each is used under its own licence, such as MIT or ISC.',
              'بُني ميني تريد ببرمجيات مفتوحة المصدر، منها React وReact Native وExpo وTanStack Query وRedux Toolkit وFastify وzod وأيقونات Lucide، وكلٌّ منها مستخدم وفق ترخيصه مثل MIT أو ISC.',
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
  for (const actor of SEEDED_ACTORS) {
    await db.insert(appUser).values(actor).onConflictDoNothing({ target: appUser.id });
  }

  for (const seed of CMS_SEED_PAGES) {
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
          draftUpdatedBy: seed.editorId,
          draftVersion: seed.draftVersion,
          publishedVersion: seed.publishedVersion,
        })
        .onConflictDoNothing({ target: cmsPage.slug })
        .returning({ id: cmsPage.id });
      // A page may already contain editor-owned drafts and releases. Leaving it untouched
      // also makes concurrent seed runs safe without a separate existence check.
      if (!page) return;

      await tx.insert(cmsPageVersion).values(
        Array.from({ length: seed.publishedVersion }, (_, index) => {
          const version = index + 1;
          return {
            pageId: page.id,
            version,
            content,
            status:
              version === seed.publishedVersion ? ('published' as const) : ('archived' as const),
            releaseOperation: 'publish' as const,
            ...(version === seed.publishedVersion ? { note: seed.note } : {}),
            publishedBy: seed.editorId,
            publishedAt: SEEDED_AT,
          };
        }),
      );
    });
  }
}
