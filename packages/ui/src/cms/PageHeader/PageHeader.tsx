import { Card } from '../../primitives/Card';
import { Icon } from '../../primitives/Icon';
import { Stack } from '../../primitives/Stack';
import { Text } from '../../primitives/Text';

export interface PageHeaderProps {
  /** Translated. The page's only level-1 heading. */
  title: string;
  /** The leaf on brand green at the end, as on `Home · 390`. Decorative. */
  mark?: boolean;
  testID?: string;
}

/** The top of a CMS page: its title in the brand colour and, on Home, the brand mark. */
export function PageHeader({ title, mark = false, testID }: PageHeaderProps) {
  return (
    <Stack direction="row" justify="between" align="center" gap={12} testID={testID}>
      <Stack grow>
        <Text variant="titleLg" tone="brand" heading={1}>
          {title}
        </Text>
      </Stack>
      {mark && (
        <Card variant="brand" padding={12} testID={testID ? `${testID}-mark` : undefined}>
          <Icon name="leaf" tone="onBrandSurface" />
        </Card>
      )}
    </Stack>
  );
}
