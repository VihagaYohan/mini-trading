import { Button, IconButton, Stack, Text, WatchlistStar } from '@sarwa/ui';
import { useNavigate } from 'react-router-dom';

import { useAppI18n } from '@/providers/i18n';
import type { StockDetail } from '../hooks/useStockDetail';

/** The card's top row: "Open full page" in the Markets card, back on the full page; the star. */
export function StockToolbar({
  symbol,
  star,
  embedded,
}: {
  symbol: string;
  star: StockDetail['star'];
  embedded: boolean;
}) {
  const { t } = useAppI18n();
  const navigate = useNavigate();
  return (
    <div className="detail-page__toolbar">
      {embedded ? (
        <Button
          variant="link"
          label={t('stock.openFullPage')}
          href={`/stocks/${symbol}`}
          onPress={() => navigate(`/stocks/${symbol}`)}
          testID="stock-open-full-page"
        />
      ) : (
        <Stack direction="row" align="center" gap={8}>
          <IconButton
            icon="back"
            accessibilityLabel={t('common.back')}
            onPress={() => navigate(-1)}
          />
          <Text variant="label" tone="secondary">
            {t('stock.title')}
          </Text>
        </Stack>
      )}
      <WatchlistStar
        {...star}
        accessibilityLabel={t('watchlist.starLabel', { symbol })}
        testID="stock-star"
      />
    </div>
  );
}
