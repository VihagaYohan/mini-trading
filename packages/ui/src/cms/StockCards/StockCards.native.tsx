import { Fragment } from 'react';
import { ScrollView, View } from 'react-native';
import { Stack } from '../../primitives/Stack';
import { useTheme } from '../../theme/ThemeProvider.native';
import { SectionHeader } from '../SectionHeader';
import { SectionMessage } from '../states';
import { StockCardSkeleton } from './StockCard';
import { STOCK_CARD_WIDTH, type StockCardsProps } from './StockCards.types';

/**
 * Stocks as cards: a row that scrolls sideways and snaps to cards, or a grid when the CMS sets
 * columns for this size class. The row follows the language: it starts on the right in Arabic.
 */
export function StockCards({
  header,
  accessibilityLabel,
  symbols,
  renderItem,
  columns,
  loading,
  loadingLabel,
  error,
  empty,
  testID,
}: StockCardsProps) {
  const { theme } = useTheme();
  // With nothing to show, the header goes too: a title over nothing would look broken.
  if (!loading && !error && !symbols.length && !empty) return null;
  const gap = theme.space[12];
  const cards = loading
    ? [0, 1, 2].map((index) => <StockCardSkeleton key={index} />)
    : symbols.map((symbol) => <Fragment key={symbol}>{renderItem(symbol)}</Fragment>);
  const showsCards = loading || (!error && symbols.length > 0);
  // While loading, the group is one element that says its name and "Loading": the skeletons
  // inside are hidden.
  const group = {
    accessibilityRole: 'list' as const,
    accessible: Boolean(loading),
    accessibilityLabel: loading ? `${accessibilityLabel}, ${loadingLabel}` : accessibilityLabel,
    accessibilityState: { busy: Boolean(loading) },
  };

  return (
    <Stack gap={12} testID={testID}>
      {header && <SectionHeader {...header} />}
      {!showsCards ? (
        <SectionMessage error={error} empty={empty} testID={testID} />
      ) : columns ? (
        <View
          {...group}
          testID={testID && `${testID}-grid`}
          style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -gap / 2 }}
        >
          {cards.map((card) => (
            <View key={card.key} style={{ width: `${100 / columns}%`, padding: gap / 2 }}>
              {card}
            </View>
          ))}
        </View>
      ) : (
        <ScrollView
          {...group}
          testID={testID && `${testID}-row`}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={STOCK_CARD_WIDTH + gap}
          decelerationRate="fast"
          contentContainerStyle={{ gap }}
        >
          {cards.map((card) => (
            <View key={card.key} style={{ width: STOCK_CARD_WIDTH }}>
              {card}
            </View>
          ))}
        </ScrollView>
      )}
    </Stack>
  );
}
