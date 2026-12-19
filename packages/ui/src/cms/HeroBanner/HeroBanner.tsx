import { Button } from '../../primitives/Button';
import { Card } from '../../primitives/Card';
import { Icon, type IconName } from '../../primitives/Icon';
import { Stack } from '../../primitives/Stack';
import { Text } from '../../primitives/Text';
import { Picture } from '../Picture';

export interface HeroBannerProps {
  /** Translated, like every text here. The page's heading. */
  title: string;
  body?: string;
  image?: { url: string; alt: string };
  /** Shown when there is no image. Default: `leaf`, the brand mark. */
  icon?: IconName;
  action?: { label: string; onPress: () => void; href?: string };
  /** Default: 1, the page's title. 2 when the screen already has one, or for a second banner. */
  headingLevel?: 1 | 2;
  testID?: string;
}

/** The opening of a CMS page, as in `CMS · Investing basics`: mark, title, a line and one action. */
export function HeroBanner({
  title,
  body,
  image,
  icon = 'leaf',
  action,
  headingLevel = 1,
  testID,
}: HeroBannerProps) {
  const mark = <Icon name={icon} size="lg" tone="brand" />;
  return (
    <Card variant="raised" padding={24} testID={testID}>
      <Stack gap={16}>
        {image ? <Picture {...image} fallback={mark} /> : mark}
        <Stack gap={8}>
          <Text variant="titleMd" tone="brand" heading={headingLevel}>
            {title}
          </Text>
          {body && (
            <Text variant="bodyMd" tone="brand">
              {body}
            </Text>
          )}
        </Stack>
        {action && (
          <Stack direction="row">
            <Button {...action} />
          </Stack>
        )}
      </Stack>
    </Card>
  );
}
