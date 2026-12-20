import type { IconName } from '../Icon';

interface InputBase {
  /** Translated. Shown above the field, unless `hideLabel` is set. */
  label: string;
  /** For screen readers only, such as in a search field with an icon. */
  hideLabel?: boolean;
  value: string;
  onChange: (value: string) => void;
  /** Enter on the web, the return key on native. */
  onSubmit?: () => void;
  /**
   * Default: `text`. Sets the keyboard and the autofill. `number` keeps the value a string.
   * `password` hides what is typed.
   */
  type?: 'text' | 'search' | 'email' | 'number' | 'password';
  placeholder?: string;
  /** Below the field. An error replaces it. */
  hint?: string;
  /** Translated. Marks the field as wrong and is read aloud. */
  error?: string;
  /** At the start of the field. Default: a magnifier for `search`. */
  icon?: IconName;
  disabled?: boolean;
  /** Only the web has a state for this, so say it in the label or the hint too. */
  required?: boolean;
  maxLength?: number;
  /** For symbols, numbers and addresses: left to right, also in Arabic. */
  ltr?: boolean;
  testID?: string;
}

/** With a label for it, a button to clear the field shows while there is text. */
export type InputProps = InputBase & { clearLabel?: string };
