import { Button } from '../../primitives/Button';
import { Card } from '../../primitives/Card';
import { Icon } from '../../primitives/Icon';
import { Stack } from '../../primitives/Stack';
import { Text } from '../../primitives/Text';
import { Picture } from '../Picture';

interface PromoBase {
  /** Translated, like every text here. */
  title: string;
  body?: string;
  image?: { url: string; alt: string };
  /** Default: `neutral`. `brand` is the dark green card of `CMS · Investing basics`. */
  tone?: 'neutral' | 'brand' | 'accent';
  testID?: string;
}

/** The whole card opens one place; its call to action is a line of text, not a second control. */
interface PressablePromo extends PromoBase {
  onPress: () => void;
  href?: string;
  /** "Sign in with Google". Read with the title as the card's name. */
  ctaLabel?: string;
  action?: never;
}

/** A card with its own button. */
interface StaticPromo extends PromoBase {
  onPress?: never;
  href?: never;
  ctaLabel?: never;
  action?: { label: string; onPress: () => void; href?: string };
}

export type PromoCardProps = PressablePromo | StaticPromo;

const VARIANT = { neutral: 'flat', accent: 'raised', brand: 'brand' } as const;

export function PromoCard(input: PromoCardProps) {
  // A button would not stand out on the green card in the dark theme, so there the whole card is
  // pressable and the action is its call to action.
  const props: PromoCardProps =
    input.tone === 'brand' && input.action
      ? {
          ...input,
          action: undefined,
          onPress: input.action.onPress,
          href: input.action.href,
          ctaLabel: input.action.label,
        }
      : input;
  const { title, body, image, tone = 'neutral', testID } = props;
  const onBrand = tone === 'brand';
  const content = (
    <Stack gap={12}>
      {image && <Picture {...image} />}
      <Stack gap={4}>
        <Text
          variant="bodyMd"
          weight="semibold"
          tone={onBrand ? 'onBrandSurface' : tone === 'accent' ? 'brand' : 'primary'}
          heading={3}
        >
          {title}
        </Text>
        {body && (
          <Text variant="label" tone={onBrand ? 'onBrandSurface' : 'secondary'}>
            {body}
          </Text>
        )}
      </Stack>
      {props.ctaLabel && (
        <Stack direction="row" gap={4} align="center">
          {/* Shrinks, so a long label wraps and the arrow stays on the screen. */}
          <Stack>
            <Text variant="label" weight="semibold" tone={onBrand ? 'onBrandSurface' : 'brand'}>
              {props.ctaLabel}
            </Text>
          </Stack>
          <Icon name="forward" size="sm" tone={onBrand ? 'onBrandSurface' : 'brand'} />
        </Stack>
      )}
      {props.action && (
        <Stack direction="row">
          <Button variant="secondary" {...props.action} />
        </Stack>
      )}
    </Stack>
  );

  if (props.onPress) {
    return (
      <Card
        variant={VARIANT[tone]}
        padding={20}
        onPress={props.onPress}
        href={props.href}
        // Native reads the label in place of the content, so the body is in it too.
        accessibilityLabel={[title, body, props.ctaLabel].filter(Boolean).join(', ')}
        testID={testID}
      >
        {content}
      </Card>
    );
  }
  return (
    <Card variant={VARIANT[tone]} padding={20} testID={testID}>
      {content}
    </Card>
  );
}
