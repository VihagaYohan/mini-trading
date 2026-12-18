import { Dimensions } from 'react-native';
import { WindowSizeContext, type WindowSize } from '@mini/core/size';
import { type PropsWithChildren } from 'react';

const windowSize: WindowSize = {
  width: () => Dimensions.get('window').width,
  subscribe: (listener) => Dimensions.addEventListener('change', listener).remove,
};

/** Exposes the native window as the platform-neutral size port used by the shell. */
export function WindowSizeProvider({ children }: PropsWithChildren) {
  return <WindowSizeContext.Provider value={windowSize}>{children}</WindowSizeContext.Provider>;
}
