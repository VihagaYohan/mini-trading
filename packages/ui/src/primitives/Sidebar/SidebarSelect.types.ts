import type { IconName } from '../Icon/Icon.types';

export interface SidebarSelectOption<Value extends string> {
  value: Value;
  /** Translated, or the language's own name. */
  label: string;
  /** For a language option: its code, so screen readers say it in that language. */
  lang?: string;
}

/** A setting at the bottom of the web sidebar: icon, current value and a chevron that opens the choices. */
export interface SidebarSelectProps<Value extends string> {
  icon: IconName;
  /** Translated: "Language". Read before the value. */
  accessibilityLabel: string;
  value: Value;
  options: readonly SidebarSelectOption<Value>[];
  onChange: (value: Value) => void;
  testID?: string;
}
