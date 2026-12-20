import { formatPrice } from '@mini/core/i18n';
import { PriceChart, RangeSelector } from '@sarwa/ui';
import { useMemo } from 'react';

import { useAppI18n } from '@/providers/i18n';
import type { StockDetail } from '../hooks/useStockDetail';
import { dateText } from '../utils/date-text';

/** The chart with its ranges: above it on phones, centred under it in the cards. */
export function StockChart({
  detail,
  summary,
  rangesBelow,
}: {
  detail: StockDetail;
  /** One sentence for screen readers. */
  summary: string;
  rangesBelow: boolean;
}) {
  const { t, locale } = useAppI18n();
  const { history, points, range, setRange } = detail;
  const rangeNames = useMemo(
    () => ({
      '1D': t('stock.range.1D'),
      '1W': t('stock.range.1W'),
      '1M': t('stock.range.1M'),
      '1Y': t('stock.range.1Y'),
      '5Y': t('stock.range.5Y'),
    }),
    [t],
  );

  const ranges = (
    <RangeSelector
      accessibilityLabel={t('stock.range.label')}
      names={rangeNames}
      value={range}
      onChange={setRange}
      disabled={history.isFetching && !history.data}
      testID="stock-ranges"
    />
  );
  const chart = (
    <div className="detail-page__chart">
      <PriceChart
        points={points}
        state={history.isPending ? 'loading' : history.isError ? 'error' : 'ready'}
        live={range === '1D'}
        accessibilityLabel={summary}
        formatPrice={formatPrice}
        formatTime={(time) => dateText(time, locale, true)}
        formatAxis={(time) => dateText(time, locale, false)}
        texts={{
          loading: t('stock.chart.loading', { range: t(`stock.range.${range}` as const) }),
          errorTitle: t('stock.chart.errorTitle'),
          errorBody: t('stock.chart.errorBody'),
          retry: t('common.retry'),
          emptyTitle: t('stock.chart.emptyTitle'),
          emptyBody: t('stock.chart.emptyBody'),
        }}
        onRetry={() => void history.refetch()}
        testID="stock-chart"
      />
    </div>
  );

  return rangesBelow ? (
    <>
      {chart}
      <div className="detail-page__ranges">{ranges}</div>
    </>
  ) : (
    <>
      {ranges}
      {chart}
    </>
  );
}
