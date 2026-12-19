import type { ButtonVariant } from '../Button';
import type { IconName } from '../Icon';

export interface IconButtonProps {
  icon: IconName;
  /** Translated. There is no text to see, so it is required. */
  accessibilityLabel: string;
  onPress?: () => void;
  href?: string;
  /** Default: `ghost`. */
  variant?: Exclude<ButtonVariant, 'link'>;
  /** Makes it a toggle that is on or off. The label stays the same in both states. */
  pressed?: boolean;
  disabled?: boolean;
  testID?: string;
}
