export interface SegmentedOption<Value extends string> {
  value: Value;
  /** Translated and short: "1D". */
  label: string;
  /** For short forms: "1 day". */
  accessibilityLabel?: string;
  /** Web: when the label is in another language than the page, so that it is pronounced right. */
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
  testID?: string;
}
