import { Column, HideIfNarrow, KeepWidth } from '../../internal/RowParts';
import { Avatar } from '../../primitives/Avatar';
import { Icon } from '../../primitives/Icon';
import { ListItem } from '../../primitives/List';
import { Skeleton } from '../../primitives/Skeleton';
import { Stack } from '../../primitives/Stack';
import { Text } from '../../primitives/Text';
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
  /**
   * Default: `list`. `table` is the website's (`Web · Markets · 1440`): 1D, Price, Change and
   * % Change each in a column under a `StockTableHeader`.
   */
  layout?: 'list' | 'table';
  /** `table` only. Formatted, with its sign: "+2.24". */
  changeAbsText?: string;
  testID?: string;
}

/** Column widths of the table layout, from `Web · Markets · 1440`. */
export const STOCK_TABLE_COLUMNS = { sparkline: 74, price: 84, change: 72, percent: 82 } as const;

const TONE = { up: 'up', down: 'down', flat: 'neutral' } as const;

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
  layout = 'list',
  changeAbsText,
  ...item
}: StockRowProps) {
  const change = stale ? (
    <Icon name="clock" size="sm" tone="muted" />
  ) : (
    <ChangeBadge direction={direction} text={changeText} />
  );
  if (layout === 'table') {
    const c = STOCK_TABLE_COLUMNS;
    return (
      <ListItem
        {...item}
        title={symbol}
        subtitle={name}
        leading={<Avatar name={symbol} imageUrl={logoUrl} />}
        meta={
          <>
            <Column width={c.sparkline}>
              {sparkline && <Sparkline prices={sparkline} direction={direction} />}
            </Column>
            <Column width={c.price}>
              <PriceText key={symbol} text={priceText} value={price} stale={stale} />
            </Column>
            <Column width={c.change}>
              <Text variant="label" weight="semibold" tone={TONE[direction]} ltr>
                {changeAbsText ?? ''}
              </Text>
            </Column>
            <Column width={c.percent}>{change}</Column>
          </>
        }
        action={star && <WatchlistStar {...star} />}
      />
    );
  }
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
              {change}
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

export interface StockTableHeaderProps {
  /** Translated column names. */
  labels: { symbol: string; sparkline: string; price: string; change: string; percent: string };
  /** Leaves room for, and draws, the star column. */
  star?: boolean;
}

/**
 * The column names over `StockRow`s in the `table` layout. Decorative for screen readers: each row
 * says its own values.
 */
export function StockTableHeader({ labels, star = true }: StockTableHeaderProps) {
  const c = STOCK_TABLE_COLUMNS;
  const name = (text: string) => (
    <Text variant="caption" weight="semibold" tone="muted" lines={1}>
      {text}
    </Text>
  );
  return (
    <ListItem
      title=""
      leading={name(labels.symbol)}
      meta={
        <>
          <Column width={c.sparkline}>{name(labels.sparkline)}</Column>
          <Column width={c.price}>{name(labels.price)}</Column>
          <Column width={c.change}>{name(labels.change)}</Column>
          <Column width={c.percent}>{name(labels.percent)}</Column>
        </>
      }
      action={
        star && (
          <Column width={44}>
            <Icon name="star" size="sm" tone="muted" />
          </Column>
        )
      }
    />
  );
}
