// Data for the CMS widget stories and tests. Not exported.
import { createElement } from 'react';
import { StockRow, type StockRowProps } from '../widgets/StockRow';
import { samplePrices } from '../widgets/samples';
import { StockCard } from './StockCards/StockCard';
import type { StockCardItem } from './StockCards/StockCards.types';

const noop = () => {};

export const sampleRows: Omit<StockRowProps, 'testID'>[] = [
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    price: 189.2,
    priceText: '$189.20',
    direction: 'up',
    changeText: '+1.20%',
  },
  {
    symbol: 'MSFT',
    name: 'Microsoft',
    price: 415.32,
    priceText: '$415.32',
    direction: 'down',
    changeText: '−0.84%',
  },
  {
    symbol: 'NVDA',
    name: 'NVIDIA',
    price: 135.74,
    priceText: '$135.74',
    direction: 'up',
    changeText: '+3.68%',
  },
].map((row) => ({
  ...row,
  direction: row.direction as StockRowProps['direction'],
  sparkline: samplePrices,
  accessibilityLabel: `${row.symbol}, ${row.name}, ${row.priceText}, ${row.changeText}`,
  onPress: noop,
}));

export const sampleCards: StockCardItem[] = sampleRows.map(
  ({ symbol, price, priceText, direction, changeText, accessibilityLabel, onPress }) => ({
    symbol,
    price,
    priceText,
    direction,
    changeText,
    accessibilityLabel,
    onPress,
  }),
);

export const sampleError = {
  title: 'Prices could not be loaded · تعذر تحميل الأسعار',
  body: 'Check your connection. · تحقق من اتصالك.',
  retryLabel: 'Retry · أعد المحاولة',
  onRetry: noop,
};

type Row = Omit<StockRowProps, 'testID'>;

/** `symbols` and `renderItem` for a fixed list of rows, as the app gives them with live quotes. */
export function rowsOf(rows: readonly Row[], testID?: string) {
  const bySymbol = new Map(rows.map((row) => [row.symbol, row]));
  return {
    symbols: rows.map((row) => row.symbol),
    renderItem: (symbol: string) =>
      createElement(StockRow, {
        ...bySymbol.get(symbol)!,
        testID: testID && `${testID}-${symbol}`,
      }),
  };
}

/** The same for cards. */
export function cardsOf(cards: readonly StockCardItem[], testID?: string) {
  const bySymbol = new Map(cards.map((card) => [card.symbol, card]));
  return {
    symbols: cards.map((card) => card.symbol),
    renderItem: (symbol: string) =>
      createElement(StockCard, {
        ...bySymbol.get(symbol)!,
        testID: testID && `${testID}-${symbol}`,
      }),
  };
}
