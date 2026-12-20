import { MarketsScreen } from '@/screens/MarketsScreen';
import { StockSplitLayout } from '@/shell/StockSplitLayout';

export default function MarketsLayout() {
  return <StockSplitLayout base="/markets" list={<MarketsScreen />} testID="markets-split-view" />;
}
