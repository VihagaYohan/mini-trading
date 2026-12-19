import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider.native';
import type { DividerProps } from './Divider.types';

/** A 1 px line between sections, as the separators of `List`, in the subtle border colour. Not read aloud. */
export function Divider({ testID }: DividerProps) {
  const { theme } = useTheme();
  return (
    <View
      testID={testID}
      importantForAccessibility="no"
      accessibilityElementsHidden
      style={{ height: 1, backgroundColor: theme.color.borderSubtle }}
    />
  );
}
