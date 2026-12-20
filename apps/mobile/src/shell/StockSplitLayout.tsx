import { useSizeClass } from '@mini/core/size';
import { SplitView } from '@sarwa/ui';
import { Stack, useLocalSearchParams, usePathname } from 'expo-router';
import type { ReactElement } from 'react';

import { useAppI18n } from '@/providers/i18n';
import { StockDetailScreen } from '@/screens/StockDetailScreen';

/**
 * A tab whose list opens a stock: a stack on phones, list and detail side by side on wide
 * tablets (the 1180 frames of Markets and Watchlist). `base` is the tab's path, such as `/markets`.
 */
export function StockSplitLayout({
  base,
  list,
  testID,
}: {
  base: string;
  list: ReactElement;
  testID: string;
}) {
  const sizeClass = useSizeClass();
  const { t } = useAppI18n();
  const pathname = usePathname();
  const params = useLocalSearchParams<{ symbol?: string }>();
  const pathSymbol = pathname.startsWith(`${base}/`) ? pathname.slice(base.length + 1) : undefined;
  const symbol = params.symbol ?? (pathSymbol ? decodeURIComponent(pathSymbol) : undefined);

  if (sizeClass === 'expanded') {
    return (
      <SplitView
        list={list}
        detail={symbol ? <StockDetailScreen symbol={symbol} /> : undefined}
        empty={{ title: t('markets.select.title'), body: t('markets.select.body') }}
        listLabel={t('markets.pane.list')}
        detailLabel={t('markets.pane.detail')}
        testID={testID}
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
