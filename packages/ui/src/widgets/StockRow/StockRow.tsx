import { HideIfNarrow, KeepWidth } from '../../internal/RowParts';
import { Avatar } from '../../primitives/Avatar';
import { Icon } from '../../primitives/Icon';
import { ListItem } from '../../primitives/List';
import { Skeleton } from '../../primitives/Skeleton';
import { Stack } from '../../primitives/Stack';
import type { Direction } from '../../theme/direction';
import { ChangeBadge } from '../ChangeBadge';
import { PriceText } from '../PriceText';
import { Sparkline } from '../Sparkline';
import { SPARKLINE } from '../Sparkline/Sparkline.types';
import { WatchlistStar, type WatchlistStarProps } from '../WatchlistStar';

export interface StockRowProps {
  symbol: string;
  name: string;
  logoUrl?: string | null;
  /** The price as a number: a change flashes. */
  price: number;
  /** Formatted: "$189.20". */
  priceText: string;
  direction: Direction;
  /** Formatted: "+1.20%". */
  changeText: string;
  /** Prices of the last 24 hours, oldest first. */
  sparkline?: readonly number[];
  star?: Omit<WatchlistStarProps, 'testID'>;
  /**
   * One translated sentence that starts with the symbol, so that voice control finds the row by what
   * it shows: "AAPL, Apple Inc., $189.20, up 1.20%".
   */
  accessibilityLabel: string;
  onPress: () => void;
  /** Web: makes it a link. */
  href?: string;
  /** Open in the pane next to the list. */
  selected?: boolean;
  /** The price is old: a clock takes the place of the change. Say so in `accessibilityLabel`. */
  stale?: boolean;
  testID?: string;
}

/** One stock in a `List`. */
export function StockRow({
  symbol,
  name,
  logoUrl,
  price,
  priceText,
  direction,
  changeText,
  sparkline,
  star,
  stale,
  ...item
}: StockRowProps) {
  return (
    <ListItem
      {...item}
      size="lg"
      title={symbol}
      subtitle={name}
      leading={<Avatar name={symbol} imageUrl={logoUrl} />}
      meta={
        <>
          {sparkline && (
            // On a narrow phone the symbol and the price matter more.
            <HideIfNarrow width={SPARKLINE.width} height={SPARKLINE.height}>
              <Sparkline prices={sparkline} direction={direction} />
            </HideIfNarrow>
          )}
          <KeepWidth>
            <Stack align="end">
              <PriceText key={symbol} text={priceText} value={price} stale={stale} />
              {stale ? (
                <Icon name="clock" size="sm" tone="muted" />
              ) : (
                <ChangeBadge direction={direction} text={changeText} />
              )}
            </Stack>
          </KeepWidth>
        </>
      }
      action={star && <WatchlistStar {...star} />}
    />
  );
}

/** As high as a `StockRow`. Screen readers skip it: say "Loading" once for the list. */
export const StockRowSkeleton = ({ testID }: { testID?: string }) => (
  <Stack direction="row" gap={12} padding={20} align="center" testID={testID}>
    <Skeleton shape="circle" />
    <Stack gap={8} grow>
      <Skeleton width="60%" />
      <Skeleton width="80%" height={12} />
    </Stack>
    <Skeleton width={64} />
    <Skeleton width={72} />
  </Stack>
);
