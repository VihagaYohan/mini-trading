export interface SegmentedOption<Value extends string> {
  value: Value;
  /** Translated and short: "1D". */
  label: string;
  /** For short forms: "1 day". */
  accessibilityLabel?: string;
}

/** Chooses one of two to six options. For more, use a list. */
export interface SegmentedControlProps<Value extends string> {
  /** Translated. Says what is chosen: "Period". */
  accessibilityLabel: string;
  options: readonly SegmentedOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  disabled?: boolean;
  testID?: string;
}
