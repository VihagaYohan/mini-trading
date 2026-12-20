import { WatchlistScreen } from '@/features/watchlist';
import { StockSplitLayout } from '@/shell/StockSplitLayout';

export default function WatchlistLayout() {
  return (
    <StockSplitLayout base="/watchlist" list={<WatchlistScreen />} testID="watchlist-split-view" />
  );
}
