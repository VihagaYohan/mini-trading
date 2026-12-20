import { useLocalSearchParams } from 'expo-router';

import { StockDetailScreen } from '@/features/stock-detail';

export default function StockDetailRoute() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  return <StockDetailScreen symbol={symbol} />;
}
