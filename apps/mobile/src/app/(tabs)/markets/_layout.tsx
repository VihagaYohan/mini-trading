import { useSizeClass } from '@mini/core/size';
import { SplitView } from '@sarwa/ui';
import { Stack, useLocalSearchParams, usePathname } from 'expo-router';

import { useAppI18n } from '@/providers/i18n';
import { MarketsScreen } from '@/screens/MarketsScreen';
import { StockDetailScreen } from '@/screens/StockDetailScreen';

export default function MarketsLayout() {
  const sizeClass = useSizeClass();
  const { t } = useAppI18n();
  const pathname = usePathname();
  const params = useLocalSearchParams<{ symbol?: string }>();
  const pathSymbol = pathname.match(/\/markets\/([^/]+)$/)?.[1];
  const symbol = params.symbol ?? (pathSymbol ? decodeURIComponent(pathSymbol) : undefined);

  if (sizeClass === 'expanded') {
    return (
      <SplitView
        list={<MarketsScreen />}
        detail={symbol ? <StockDetailScreen symbol={symbol} /> : undefined}
        empty={{ title: t('markets.select.title'), body: t('markets.select.body') }}
        listLabel={t('markets.pane.list')}
        detailLabel={t('markets.pane.detail')}
        testID="markets-split-view"
      />
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="[symbol]" />
    </Stack>
  );
}
