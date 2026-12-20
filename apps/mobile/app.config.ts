import { lightTheme } from '@sarwa/tokens';
import type { ExpoConfig, ConfigContext } from 'expo/config';
import { z } from 'zod';

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);
const optionalUrl = z.preprocess(emptyToUndefined, z.string().url().optional());
const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());

const parsedConfig = z
  .object({
    EXPO_PUBLIC_API_URL: optionalUrl,
    EXPO_PUBLIC_WS_URL: optionalUrl,
    EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: optionalString,
    EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME: optionalString,
    EXPO_PUBLIC_POSTHOG_API_KEY: optionalString,
    EXPO_PUBLIC_POSTHOG_HOST: optionalUrl.default('https://us.i.posthog.com'),
    STORYBOOK_ENABLED: z.preprocess(
      (value) => value === 'true' || value === '1',
      z.boolean().default(false),
    ),
    EXPO_PUBLIC_CMS_HOME: z.preprocess(
      (value) => value === 'true' || value === '1',
      z.boolean().default(false),
    ),
  })
  .parse({
    EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
    EXPO_PUBLIC_WS_URL: process.env.EXPO_PUBLIC_WS_URL,
    EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME: process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME,
    EXPO_PUBLIC_POSTHOG_API_KEY: process.env.EXPO_PUBLIC_POSTHOG_API_KEY,
    EXPO_PUBLIC_POSTHOG_HOST: process.env.EXPO_PUBLIC_POSTHOG_HOST,
    STORYBOOK_ENABLED: process.env.STORYBOOK_ENABLED,
    EXPO_PUBLIC_CMS_HOME: process.env.EXPO_PUBLIC_CMS_HOME,
  });

const appConfig = {
  apiUrl: parsedConfig.EXPO_PUBLIC_API_URL,
  wsUrl: parsedConfig.EXPO_PUBLIC_WS_URL,
  googleWebClientId: parsedConfig.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  googleIosUrlScheme: parsedConfig.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME,
  posthogHost: parsedConfig.EXPO_PUBLIC_POSTHOG_HOST,
  storybookEnabled: parsedConfig.STORYBOOK_ENABLED,
  cmsHome: parsedConfig.EXPO_PUBLIC_CMS_HOME,
};

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Mini Trade',
  slug: 'mini-trade',
  version: '0.1.0',
  orientation: 'portrait',
  scheme: 'minitrade',
  userInterfaceStyle: 'automatic',
  icon: './assets/images/icon.png',
  ios: {
    ...config.ios,
    bundleIdentifier: 'com.vihagayohan.minitrade',
  },
  android: {
    ...config.android,
    package: 'com.vihagayohan.minitrade',
    adaptiveIcon: {
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
  },
  web: {
    ...config.web,
    output: 'server',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    // RTL follows the language (on by default since SDK 58); iOS also needs the language listed.
    ['expo-localization', { supportedLocales: { ios: ['en', 'ar'], android: ['en', 'ar'] } }],
    'expo-secure-store',
    [
      'expo-splash-screen',
      {
        // As in "Splash · 390": the leaf on the brand green (`brand.primary`), in both themes.
        image: './assets/images/splash-icon.png',
        imageWidth: 72,
        backgroundColor: lightTheme.color.brandPrimary,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    apiUrl: appConfig.apiUrl,
    wsUrl: appConfig.wsUrl,
    googleWebClientId: appConfig.googleWebClientId,
    googleIosUrlScheme: appConfig.googleIosUrlScheme,
    posthogHost: appConfig.posthogHost,
    storybookEnabled: appConfig.storybookEnabled,
    cmsHome: appConfig.cmsHome,
  },
});
