import type { ReactNode } from 'react';
import { View } from 'react-native';

interface HideIfNarrowProps {
  width: number;
  height: number;
  children: ReactNode;
}

/**
 * In a row: gives its room to the others, and shows its content only if all of it fits. The content
 * comes after an empty item, so without room it wraps to a second line, which is cut off.
 */
export const HideIfNarrow = ({ width, height, children }: HideIfNarrowProps) => (
  <View
    style={{
      width,
      height,
      minWidth: 0,
      flexShrink: 1,
      flexDirection: 'row',
      flexWrap: 'wrap',
      overflow: 'hidden',
    }}
  >
    <View style={{ height }} />
    {children}
  </View>
);
