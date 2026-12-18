export interface SwitchProps {
  value: boolean;
  onChange: (value: boolean) => void;
  /** Translated. The same in both states: "Alerts", not "Turn on alerts". */
  accessibilityLabel: string;
  disabled?: boolean;
  testID?: string;
}
