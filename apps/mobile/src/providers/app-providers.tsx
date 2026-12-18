import { ThemeProvider } from '@sarwa/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { configureStore } from '@reduxjs/toolkit';
import { Provider as ReduxProvider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme } from 'react-native';
import type { PropsWithChildren } from 'react';

import { AnalyticsProvider } from './analytics';
import { FontsProvider } from './fonts';
import { I18nProvider, useAppI18n } from './i18n';
import { SessionProvider } from './session';
import { SocketProvider } from './socket';
import { WindowSizeProvider } from './window-size';

const queryClient = new QueryClient();
const store = configureStore({ reducer: {} });

function DesignSystemProvider({ children }: PropsWithChildren) {
  const scheme = useColorScheme();
  const { locale } = useAppI18n();

  return (
    <ThemeProvider theme={scheme === 'dark' ? 'dark' : 'light'} language={locale}>
      {children}
    </ThemeProvider>
  );
}

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <SafeAreaProvider>
      <WindowSizeProvider>
        <QueryClientProvider client={queryClient}>
          <ReduxProvider store={store}>
            <AnalyticsProvider>
              <I18nProvider>
                <FontsProvider>
                  <DesignSystemProvider>
                    <SessionProvider>
                      <SocketProvider>{children}</SocketProvider>
                    </SessionProvider>
                  </DesignSystemProvider>
                </FontsProvider>
              </I18nProvider>
            </AnalyticsProvider>
          </ReduxProvider>
        </QueryClientProvider>
      </WindowSizeProvider>
    </SafeAreaProvider>
  );
}
