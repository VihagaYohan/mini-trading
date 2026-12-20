import { MarketsScreen } from '@/features/markets';
import { StockSplitLayout } from '@/shell/StockSplitLayout';

export default function MarketsLayout() {
  return <StockSplitLayout base="/markets" list={<MarketsScreen />} testID="markets-split-view" />;
}
