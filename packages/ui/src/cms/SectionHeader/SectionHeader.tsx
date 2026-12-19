import { Button } from '../../primitives/Button';
import { Stack } from '../../primitives/Stack';
import { Text } from '../../primitives/Text';

export interface SectionHeaderProps {
  /** Translated. A level 2 heading, so screen readers can jump between sections. */
  title: string;
  /** "See all", with what it opens. */
  action?: { label: string; onPress: () => void; href?: string };
  testID?: string;
}

/** The title above a group of sections, as in `Home · 390`: "Your watchlist", "Top movers". */
export function SectionHeader({ title, action, testID }: SectionHeaderProps) {
  return (
    <Stack direction="row" justify="between" align="center" gap={12} testID={testID}>
      {/* Grows and shrinks, so a long title wraps and "See all" stays on the screen. */}
      <Stack grow testID={testID && `${testID}-title`}>
        <Text variant="titleMd" heading={2} lines={2}>
          {title}
        </Text>
      </Stack>
      {action && <Button variant="link" {...action} />}
    </Stack>
  );
}
