import type { ReactNode } from 'react';
import { View } from 'react-native';

interface StatusRegionProps {
  /** Without it, the region is empty and has no height. */
  children?: ReactNode;
  /** Read aloud, not shown. */
  label?: string;
  height: number;
  testID?: string;
}

/** Messages in place of content with a known height. */
export const StatusRegion = ({ children, label, height, testID }: StatusRegionProps) => (
  <View
    testID={testID}
    accessible={Boolean(label)}
    accessibilityLabel={label}
    accessibilityLiveRegion="polite"
    style={{
      minHeight: children ? height : 0,
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    {children}
  </View>
);
