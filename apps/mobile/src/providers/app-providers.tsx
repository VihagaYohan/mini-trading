import { ThemeProvider } from '@sarwa/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { configureStore } from '@reduxjs/toolkit';
import { Provider as ReduxProvider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme } from 'react-native';
import type { PropsWithChildren } from 'react';
import { quotesReducer } from '@mini/core/market';

import { AnalyticsProvider } from './analytics';
import { FontsProvider } from './fonts';
import { I18nProvider, useAppI18n } from './i18n';
import { MarketProvider } from './market';
import { PageProvider } from './page';
import { SessionProvider } from './session';
import { SocketProvider } from './socket';
import { WindowSizeProvider } from './window-size';
import { WatchlistProvider } from './watchlist';

const queryClient = new QueryClient();
const store = configureStore({ reducer: { quotes: quotesReducer } });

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
                    <MarketProvider>
                      <PageProvider>
                        <WatchlistProvider>
                          <SessionProvider>
                            <SocketProvider>{children}</SocketProvider>
                          </SessionProvider>
                        </WatchlistProvider>
                      </PageProvider>
                    </MarketProvider>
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
