import type { ReactNode } from 'react';
import { View } from 'react-native';
import { InsideRow } from './InsideRow';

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

/** In a row: does not give room to the others. */
export const KeepWidth = ({ children }: { children: ReactNode }) => (
  <View style={{ flexShrink: 0 }}>
    <InsideRow value={false}>{children}</InsideRow>
  </View>
);

/** A table cell of a fixed width, so a header above lines up. Its content sits at the end. */
export const Column = ({ width, children }: { width: number; children?: ReactNode }) => (
  <View style={{ width, flexShrink: 0, alignItems: 'flex-end' }}>
    <InsideRow value={false}>{children}</InsideRow>
  </View>
);
