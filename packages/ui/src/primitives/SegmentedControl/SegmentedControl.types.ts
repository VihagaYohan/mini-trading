import type { Tone } from '../../theme/tones.types';

export interface SegmentedOption<Value extends string> {
  value: Value;
  /** Translated and short: "1D". */
  label: string;
  /** For short forms: "1 day". */
  accessibilityLabel?: string;
  /** When the label is in another language than the page, so that it is pronounced right. */
  lang?: string;
}

/** Chooses one of two to six options. For more, use a list. */
export interface SegmentedControlProps<Value extends string> {
  /** Translated. Says what is chosen: "Period". */
  accessibilityLabel: string;
  options: readonly SegmentedOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  disabled?: boolean;
  /**
   * Default: `segmented`, a bordered box with a filled choice. `tabs` is a row of words, the chosen
   * one bold in the brand colour, as "Gainers / Losers" in `Home · 390`. Both keep 44 high targets.
   */
  variant?: 'segmented' | 'tabs';
  testID?: string;
}

/** The text colour of one option. */
export function segmentTone(tabs: boolean, selected: boolean, disabled = false): Tone {
  if (disabled) return 'muted';
  if (tabs) return selected ? 'brand' : 'muted';
  return selected ? 'onBrand' : 'secondary';
}
