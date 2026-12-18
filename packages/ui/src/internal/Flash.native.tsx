import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider.native';

/** A background for a short time. */
export function Flash({ flash, children }: { flash?: 'up' | 'down'; children: ReactNode }) {
  const { color, radius } = useTheme().theme;
  const background = { up: color.priceFlashUp, down: color.priceFlashDown };
  return (
    <View
      style={{
        borderRadius: radius.sm,
        backgroundColor: flash ? background[flash] : 'transparent',
      }}
    >
      {children}
    </View>
  );
}
