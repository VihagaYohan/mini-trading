import { Flash } from '../../internal/Flash';
import { useFlash } from '../../internal/useFlash';
import { Skeleton } from '../../primitives/Skeleton';
import { Text } from '../../primitives/Text';

export interface PriceTextProps {
  /** Formatted: "$189.20". */
  text: string;
  /** The same price as a number. A change makes it flash. Give it a `key` when the stock changes. */
  value?: number;
  /** 16, 24 or 44. Default: `md`. */
  size?: 'md' | 'lg' | 'display';
  /** Too old to trust. Show a clock or a message near it: the colour alone does not say it. */
  stale?: boolean;
  loading?: boolean;
  testID?: string;
}

const VARIANT = { md: 'price', lg: 'priceLg', display: 'display' } as const;
const SKELETON = {
  md: { width: 72, height: 24 },
  lg: { width: 110, height: 36 },
  display: { width: 180, height: 54 },
};

export function PriceText({ text, value, size = 'md', stale, loading, testID }: PriceTextProps) {
  const flash = useFlash(value);
  if (loading) return <Skeleton {...SKELETON[size]} testID={testID} />;
  return (
    <Flash flash={stale ? undefined : flash}>
      <Text variant={VARIANT[size]} tone={stale ? 'muted' : 'primary'} testID={testID}>
        {text}
      </Text>
    </Flash>
  );
}
