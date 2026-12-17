import { Tinted } from '../../internal/Tinted';
import type { StatusTone } from '../../internal/Tinted.types';
import { useAnnounce } from '../../internal/useAnnounce';
import { Button } from '../Button';
import { Icon, type IconName } from '../Icon';
import { IconButton } from '../IconButton';
import { Stack } from '../Stack';
import { Text } from '../Text';

const ICONS: Record<StatusTone, IconName> = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'error',
};

interface BannerBase {
  /** Translated. */
  message: string;
  /** Default: `info`. `danger` is read aloud at once. Screen readers on the web may skip
   * the others when they appear; use a toast for news that must be heard. */
  tone?: StatusTone;
  /** Default: the icon of the tone. */
  icon?: IconName;
  action?: { label: string; onPress: () => void };
  /** Not read aloud, because something around it does that. */
  quiet?: boolean;
  testID?: string;
}

/** To let people hide it, pass both. */
type Dismiss =
  { onDismiss: () => void; dismissLabel: string } | { onDismiss?: never; dismissLabel?: never };

export type BannerProps = BannerBase & Dismiss;

/** A message about the page or the app that stays: offline, market closed, saved as draft. */
export function Banner({
  message,
  tone = 'info',
  icon,
  action,
  onDismiss,
  dismissLabel,
  quiet,
  testID,
}: BannerProps) {
  useAnnounce(quiet ? undefined : message);
  return (
    <Tinted tone={tone} testID={testID}>
      <Stack direction="row" gap={8} padding={4} align="center">
        <Stack
          direction="row"
          gap={12}
          padding={12}
          align="center"
          grow
          role={quiet ? undefined : tone === 'danger' ? 'alert' : 'status'}
        >
          <Icon name={icon ?? ICONS[tone]} tone={tone} />
          <Stack grow>
            <Text variant="label">{message}</Text>
          </Stack>
        </Stack>
        {action && (
          <Button variant="ghost" size="sm" label={action.label} onPress={action.onPress} />
        )}
        {onDismiss && (
          <IconButton icon="close" accessibilityLabel={dismissLabel} onPress={onDismiss} />
        )}
      </Stack>
    </Tinted>
  );
}
