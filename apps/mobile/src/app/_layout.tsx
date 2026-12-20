import { Stack } from 'expo-router';

import { AppProviders } from '@/providers/app-providers';
import { NavigationThemeProvider } from '@/providers/navigation-theme';

export default function RootLayout() {
  return (
    <AppProviders>
      <NavigationThemeProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="sign-in" options={{ presentation: 'modal' }} />
        </Stack>
      </NavigationThemeProvider>
    </AppProviders>
  );
}
