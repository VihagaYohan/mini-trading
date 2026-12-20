import {
  formatPercent,
  formatPercentChange,
  formatPrice,
  formatPriceChange,
} from '@mini/core/i18n';
import { useSizeClass } from '@mini/core/size';
import { ConnectionStatus, ErrorState, Stack, StockHeader, Text } from '@sarwa/ui';
import { useNavigate, useParams } from 'react-router-dom';

import { useAppI18n } from '@/providers/i18n';
import { DetailFrame } from './components/DetailFrame';
import { StockChart } from './components/StockChart';
import { StockKeyStats } from './components/StockKeyStats';
import { StockToolbar } from './components/StockToolbar';
import { useStockDetail } from './hooks/useStockDetail';
import './stock-detail.css';

type Direction = 'up' | 'down' | 'flat';
const suffix = (direction: Direction) =>
  direction === 'up' ? 'Up' : direction === 'down' ? 'Down' : 'Flat';

/**
 * One stock: a page on phones and tablets, the card beside the Markets list (`embedded`), and
 * on a computer the full page of `Web · Detail · 1440`, with the statistics in their own card.
 */
export function StockDetailScreen({
  symbol: propSymbol,
  embedded = false,
}: {
  symbol?: string;
  embedded?: boolean;
}) {
  const params = useParams<{ symbol?: string }>();
  const symbol = propSymbol ?? params.symbol ?? '';
  const { t } = useAppI18n();
  const navigate = useNavigate();
  const sizeClass = useSizeClass();
  const detail = useStockDetail(symbol);
  const { stock, quote, change, points, range, socket, stale, star } = detail;
  const showBack = !embedded && sizeClass !== 'expanded';

  if (stock.isError) {
    return (
      <DetailFrame showBack={showBack} onBack={() => navigate(-1)}>
        <ErrorState
          title={t('errors.generic')}
          body={t('errors.checkConnection')}
          action={{ label: t('common.retry'), onPress: () => void stock.refetch() }}
          layout="page"
          testID="stock-detail-error"
        />
      </DetailFrame>
    );
  }

  const name = detail.detail?.stock.name ?? symbol;
  const direction = change?.direction ?? 'flat';
  const price = quote?.price ?? Number.NaN;
  const percentChange = change?.ratio ?? Number.NaN;
  const rangeName = t(`stock.range.${range}` as const);
  const chartSummary = change
    ? t(`stock.chart.summary${suffix(direction)}` as const, {
        range: rangeName,
        percent: formatPercent(percentChange),
        from: formatPrice(points[0]?.price ?? price),
        to: formatPrice(price),
      })
    : t('stock.chart.loading', { range: rangeName });
  // On a computer the stock sits in cards, as in `Web · Markets · 1440` and `Web · Detail · 1440`.
  const card = embedded || sizeClass === 'expanded';

  const main = (
    <Stack gap={16}>
      <ConnectionStatus
        status={socket === 'connected' ? 'connected' : 'offline'}
        message={t('common.connection.reconnecting')}
        retry={{ label: t('common.retry'), onPress: () => void stock.refetch() }}
      />
      {card && <StockToolbar symbol={symbol} star={star} embedded={embedded} />}
      <StockHeader
        symbol={symbol}
        name={name}
        exchange={detail.detail?.stock.exchange ?? '—'}
        logoUrl={detail.detail?.stock.logoUrl}
        price={price}
        priceText={formatPrice(price)}
        direction={direction}
        changeText={`${formatPriceChange(change?.absolute ?? Number.NaN)} (${formatPercentChange(percentChange)})`}
        changeLabel={
          change
            ? t(`stock.spoken.${direction}` as const, {
                symbol,
                name,
                price: formatPrice(price),
                percent: formatPercentChange(percentChange),
              })
            : undefined
        }
        periodLabel={t('stock.today')}
        staleLabel={stale ? t('common.connection.reconnecting') : undefined}
        loading={stock.isPending}
        layout={card ? 'stacked' : 'inline'}
        star={
          card ? undefined : { ...star, accessibilityLabel: t('watchlist.starLabel', { symbol }) }
        }
        testID="stock-header"
      />
      <StockChart detail={detail} summary={chartSummary} rangesBelow={card} />
    </Stack>
  );

  if (card && !embedded) {
    return (
      <div className="detail-page detail-page--full">
        <Text variant="titleLg" tone="brand" heading={1}>
          {`${t('markets.title')} / ${symbol}`}
        </Text>
        <div className="detail-page__columns">
          <div className="detail-card">{main}</div>
          <div className="detail-card">
            <StockKeyStats detail={detail} columns={2} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <DetailFrame showBack={showBack} onBack={() => navigate(-1)}>
      <div className="detail-page__content">
        <Stack gap={16}>
          {main}
          <StockKeyStats detail={detail} columns={card ? 2 : undefined} />
        </Stack>
      </div>
    </DetailFrame>
  );
}
