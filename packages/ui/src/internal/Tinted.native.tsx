import { View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider.native';
import { toneColors } from '../theme/tones';
import { alpha, TINT } from './alpha';
import { InsideRow } from './InsideRow';
import type { TintedProps } from './Tinted.types';

/** A soft background in the colour of a status. */
export function Tinted({ tone, children, testID }: TintedProps) {
  const { theme } = useTheme();
  return (
    <View
      testID={testID}
      style={{
        borderRadius: theme.radius.md,
        backgroundColor:
          tone === 'neutral'
            ? theme.color.borderSubtle
            : alpha(theme.color[toneColors[tone]], TINT),
      }}
    >
      <InsideRow value={false}>{children}</InsideRow>
    </View>
  );
}
