import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider.native';
import type { StackProps } from './Stack.types';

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
        // As on the web: long text wraps instead of pushing its neighbours out.
        flexShrink: 1,
        ...(grow && { flex: 1 }),
      }}
    >
      {children}
    </View>
  );
}
