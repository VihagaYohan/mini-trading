import { ActivityIndicator } from 'react-native';
import { useTheme } from '../theme/ThemeProvider.native';
import { toneColors } from '../theme/tones';
import type { Tone } from '../theme/tones.types';

export function Spinner({ tone }: { tone: Tone }) {
  const { theme } = useTheme();
  return <ActivityIndicator size="small" color={theme.color[toneColors[tone]]} />;
}
