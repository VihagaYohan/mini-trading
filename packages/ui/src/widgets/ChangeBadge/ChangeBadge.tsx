import { Tinted } from '../../internal/Tinted';
import { Stack } from '../../primitives/Stack';
import { Text } from '../../primitives/Text';
import { directionTones, type Direction } from '../../theme/direction';

export interface ChangeBadgeProps {
  /** Of the number as it is shown: a change that rounds to 0.00% is `flat`. */
  direction: Direction;
  /** Formatted, with its sign: "+1.20%" or "+$2.24 (+1.20%)". */
  text: string;
  /** Default: `plain`. */
  variant?: 'plain' | 'pill';
  /** 14 or 16. Default: `sm`. */
  size?: 'sm' | 'md';
  /** Translated, when the sign is not enough: "Up 1.20% today". */
  accessibilityLabel?: string;
  testID?: string;
}

// With a space that does not break.
const ARROW = { up: '▲\u00a0', down: '▼\u00a0', flat: '' };
const TINT = { up: 'success', down: 'danger', flat: 'neutral' } as const;

export function ChangeBadge({
  direction,
  text,
  variant = 'plain',
  size = 'sm',
  // Screen readers would read the arrow as "black up-pointing triangle".
  accessibilityLabel = text,
  testID,
}: ChangeBadgeProps) {
  const change = (
    <Text
      variant={size === 'sm' ? 'label' : 'bodyMd'}
      weight={size === 'sm' ? 'regular' : 'semibold'}
      // The neutral colour is too faint on the neutral pill.
      tone={variant === 'pill' && direction === 'flat' ? 'secondary' : directionTones[direction]}
      ltr
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      {ARROW[direction] + text}
    </Text>
  );
  if (variant === 'plain') return change;
  return (
    <Stack direction="row">
      <Tinted tone={TINT[direction]}>
        <Stack padding={4}>{change}</Stack>
      </Tinted>
    </Stack>
  );
}
