import { useSizeClass } from '@mini/core/size';
import { lightTheme } from '@sarwa/tokens';
import { useMemo } from 'react';

const { space } = lightTheme;

/**
 * The page margin of the design: 20 on phones, 32 from the 820 tablet frames up. Spacing is the
 * same in both themes, so the light theme's scale is enough.
 */
export function useScreenPadding() {
  const sizeClass = useSizeClass();
  return useMemo(() => {
    const padding = sizeClass === 'compact' ? space[20] : space[32];
    return { padding, paddingBottom: padding + space[12] };
  }, [sizeClass]);
}
