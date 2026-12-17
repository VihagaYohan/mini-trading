import { createContext, useContext } from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider.native';
import type { StackProps } from './Stack.types';

const InsideRow = createContext(false);

const FLEX = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
  between: 'space-between',
} as const;

export function Stack({
  children,
  direction = 'column',
  gap = 0,
  padding = 0,
  align = 'stretch',
  justify = 'start',
  wrap,
  grow,
  role,
  testID,
}: StackProps) {
  const { theme } = useTheme();
  const insideRow = useContext(InsideRow);
  return (
    <View
      testID={testID}
      accessibilityRole={role === 'alert' ? 'alert' : undefined}
      accessibilityLiveRegion={role && (role === 'alert' ? 'assertive' : 'polite')}
      style={{
        flexDirection: direction,
        gap: theme.space[gap],
        padding: theme.space[padding],
        alignItems: FLEX[align],
        justifyContent: FLEX[justify],
        flexWrap: wrap ? 'wrap' : 'nowrap',
        // Long text in a row wraps instead of pushing its neighbours out. Not in a column, where
        // native would let the content overlap.
        flexShrink: insideRow ? 1 : 0,
        ...(grow && { flex: 1 }),
      }}
    >
      <InsideRow value={direction === 'row'}>{children}</InsideRow>
    </View>
  );
}
