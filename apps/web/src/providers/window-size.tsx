import { WindowSizeContext } from '@mini/core/size';
import { useMemo, type PropsWithChildren } from 'react';

export function WindowSizeProvider({ children }: PropsWithChildren) {
  const value = useMemo(
    () => ({
      width: () => window.innerWidth,
      subscribe: (listener: () => void) => {
        window.addEventListener('resize', listener);
        return () => window.removeEventListener('resize', listener);
      },
    }),
    [],
  );

  return <WindowSizeContext value={value}>{children}</WindowSizeContext>;
}
