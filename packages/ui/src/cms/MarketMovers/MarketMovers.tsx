import { SegmentedControl, type SegmentedOption } from '../../primitives/SegmentedControl';
import { Stack } from '../../primitives/Stack';
import { SectionHeader, type SectionHeaderProps } from '../SectionHeader';
import { StockList, type StockListProps } from '../StockList';

export type MoversDirection = 'gainers' | 'losers';

export interface MarketMoversProps {
  header?: Omit<SectionHeaderProps, 'testID'>;
  /** Translated "Gainers" and "Losers", in that order. */
  tabs: readonly SegmentedOption<MoversDirection>[];
  /** Translated name of the tabs for screen readers: "Top movers". */
  tabsLabel: string;
  direction: MoversDirection;
  onDirectionChange: (direction: MoversDirection) => void;
  list: Omit<StockListProps, 'header' | 'testID'>;
  testID?: string;
}

/** "Top movers" of `Home · 390`: a switch between gainers and losers above their list. */
export function MarketMovers({
  header,
  tabs,
  tabsLabel,
  direction,
  onDirectionChange,
  list,
  testID,
}: MarketMoversProps) {
  return (
    <Stack gap={12} testID={testID}>
      {header && <SectionHeader {...header} />}
      <SegmentedControl
        accessibilityLabel={tabsLabel}
        options={tabs}
        value={direction}
        onChange={onDirectionChange}
        variant="tabs"
        testID={testID && `${testID}-tabs`}
      />
      <StockList {...list} testID={testID && `${testID}-${direction}`} />
    </Stack>
  );
}
