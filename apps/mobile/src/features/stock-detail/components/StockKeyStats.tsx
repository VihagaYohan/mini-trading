import { formatCompactNumber, formatPrice } from '@mini/core/i18n';
import { KeyStats, Stack, Text } from '@sarwa/ui';

import { useAppI18n } from '@/providers/i18n';
import type { StockDetail } from '../hooks/useStockDetail';

export function StockKeyStats({ detail }: { detail: StockDetail }) {
  const { t, locale } = useAppI18n();
  const { quote } = detail;
  const price = (value: number | undefined) => formatPrice(value ?? Number.NaN);
  return (
    <Stack gap={12}>
      <Text variant="titleMd" heading={2}>
        {t('stock.stats.title')}
      </Text>
      <KeyStats
        items={[
          { label: t('stock.stats.open'), value: price(quote?.open) },
          { label: t('stock.stats.previousClose'), value: price(quote?.previousClose) },
          { label: t('stock.stats.high'), value: price(quote?.high) },
          { label: t('stock.stats.low'), value: price(quote?.low) },
          {
            label: t('stock.stats.volume'),
            value: formatCompactNumber(quote?.volume ?? Number.NaN, locale),
          },
        ]}
        range={
          quote
            ? {
                low: quote.low,
                high: quote.high,
                current: quote.price,
                accessibilityLabel: t('stock.stats.dayRangeSpoken', {
                  low: formatPrice(quote.low),
                  high: formatPrice(quote.high),
                  price: formatPrice(quote.price),
                }),
              }
            : undefined
        }
        loading={detail.stock.isPending}
        testID="stock-stats"
      />
    </Stack>
  );
}
