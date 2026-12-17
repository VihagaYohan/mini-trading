import type { ReactNode } from 'react';
import { View } from 'react-native';

interface PlaceholderProps {
  /** Read aloud, not shown. */
  label?: string;
  height: number;
  testID?: string;
  children: ReactNode;
}

/** Stands in for content of a known height that is not there. */
export const Placeholder = ({ label, height, testID, children }: PlaceholderProps) => (
  <View
    testID={testID}
    accessible={Boolean(label)}
    accessibilityLabel={label}
    accessibilityLiveRegion="polite"
    style={{ minHeight: height, alignItems: 'center', justifyContent: 'center' }}
  >
    {children}
  </View>
);
