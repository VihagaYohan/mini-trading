import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import type { PropsWithChildren } from 'react';
import { useEffect } from 'react';

import AmiriFont from '@fontsource/amiri/files/amiri-arabic-400-normal.woff2';
import FrauncesFont from '@fontsource/fraunces/files/fraunces-latin-400-normal.woff2';
import IBMPlexSansArabicFont from '@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2';
import InterFont from '@fontsource/inter/files/inter-latin-400-normal.woff2';
import PlusJakartaSansFont from '@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-400-normal.woff2';

SplashScreen.preventAutoHideAsync().catch(() => {});

const fontMap = {
  Fraunces: FrauncesFont,
  Amiri: AmiriFont,
  'Plus Jakarta Sans': PlusJakartaSansFont,
  'IBM Plex Sans Arabic': IBMPlexSansArabicFont,
  Inter: InterFont,
};

export function FontsProvider({ children }: PropsWithChildren) {
  const [loaded, error] = useFonts(fontMap);

  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync();
  }, [error, loaded]);

  if (!loaded && !error) return null;
  return children;
}
