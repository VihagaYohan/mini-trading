import { quoteChangeOf, useStocks } from '@mini/core/market';
import { formatPercentChange, formatPrice, formatPriceChange } from '@mini/core/i18n';
import { Button, Card, MarketSummaryCard, Stack, Text } from '@sarwa/ui';
import { lazy, Suspense } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useFlag } from '@mini/core/flags';

import { useAnalytics } from '@/providers/analytics';
import { useAppI18n } from '@/providers/i18n';
import { useMarketClient } from '@/providers/market';

// CMS pages, their bindings and widget views load in their own chunk, off the first load.
const CmsPageScreen = lazy(() =>
  import('@/cms/CmsPageScreen').then((module) => ({ default: module.CmsPageScreen })),
);

export function HomeScreen() {
  const cmsHome = useFlag('cms-home');
  if (!cmsHome) return <CodeBuiltHomeScreen />;
  return (
    <Suspense fallback={null}>
      <CmsPageScreen slug="home" fallback={<CodeBuiltHomeScreen />} />
    </Suspense>
  );
}

/** `/page/:slug`: a CMS page that a section's action opens. */
export function CmsPageRoute() {
  const { slug = 'home' } = useParams();
  return (
    <Suspense fallback={null}>
      <CmsPageScreen key={slug} slug={slug} />
    </Suspense>
  );
}

export function CodeBuiltHomeScreen() {
  const { t } = useAppI18n();
  const navigate = useNavigate();
  const analytics = useAnalytics();
  const stocks = useStocks(useMarketClient());
  const lead = stocks.data?.items[0];
  const change = lead ? quoteChangeOf(lead.quote) : undefined;
  const direction = change?.direction ?? 'flat';
  const changeLabel = change
    ? t(
        `home.summary.change${direction === 'up' ? 'Up' : direction === 'down' ? 'Down' : 'Flat'}` as const,
        {
          change: formatPriceChange(change.absolute),
          percent: formatPercentChange(change.ratio),
        },
      )
    : '';

  return (
    <div className="screen-frame screen-frame--narrow">
      <Stack gap={24}>
        <Stack gap={4}>
          <Text variant="titleLg" heading={1}>
            {t('home.title')}
          </Text>
          <Text variant="caption" tone="secondary">
            {t('common.disclaimer')}
          </Text>
        </Stack>
        <MarketSummaryCard
          title={t('home.marketOverview')}
          subtitle={`${t('home.simulatedIndex')} · ${t('common.simulatedMarket')}`}
          valueText={lead ? formatPrice(lead.quote.price) : ''}
          direction={direction}
          changeText={changeLabel}
          changeLabel={changeLabel}
          prices={lead?.sparkline ?? []}
          loading={stocks.isPending}
          onPress={() => {
            analytics.track('home_market_opened');
            navigate('/markets');
          }}
          accessibilityLabel={t(
            `home.summary.spoken${direction === 'up' ? 'Up' : direction === 'down' ? 'Down' : 'Flat'}` as const,
            {
              name: t('home.simulatedIndex'),
              value: lead ? formatPrice(lead.quote.price) : '',
              percent: change ? formatPercentChange(change.ratio) : '',
            },
          )}
          testID="home-market-summary"
        />
        <div className="home-page__cards">
          <Card variant="raised">
            <Stack gap={12}>
              <Text variant="titleMd" heading={2}>
                {t('home.yourWatchlist')}
              </Text>
              <Text variant="label" tone="secondary">
                {t('watchlist.tip')}
              </Text>
              <Button
                label={t('nav.watchlist')}
                variant="secondary"
                onPress={() => navigate('/watchlist')}
              />
            </Stack>
          </Card>
          <Card variant="raised">
            <Stack gap={12}>
              <Text variant="titleMd" heading={2}>
                {t('home.topMovers')}
              </Text>
              <Text variant="label" tone="secondary">
                {t('home.allStocks')}
              </Text>
              <Button
                label={t('nav.markets')}
                variant="secondary"
                onPress={() => navigate('/markets')}
              />
            </Stack>
          </Card>
        </div>
      </Stack>
    </div>
  );
}
