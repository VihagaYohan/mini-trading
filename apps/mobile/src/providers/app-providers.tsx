import { ThemeProvider, ToastProvider } from '@sarwa/ui';
import { configureStore } from '@reduxjs/toolkit';
import { Provider as ReduxProvider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { PropsWithChildren } from 'react';
import { quotesReducer } from '@mini/core/market';

import { AnalyticsProvider } from './analytics';
import { FontsProvider } from './fonts';
import { I18nProvider, useAppI18n } from './i18n';
import { MarketProvider } from './market';
import { PageProvider } from './page';
import { QueryProvider } from './query';
import { SessionProvider } from './session';
import { SocketProvider } from './socket';
import { AppThemeProvider, useAppTheme } from './theme';
import { WindowSizeProvider } from './window-size';
import { WatchlistProvider } from './watchlist';

const store = configureStore({ reducer: { quotes: quotesReducer } });

function DesignSystemProvider({ children }: PropsWithChildren) {
  const { theme } = useAppTheme();
  const { locale, t } = useAppI18n();

  return (
    <ThemeProvider theme={theme} language={locale}>
      <ToastProvider closeLabel={t('common.close')}>{children}</ToastProvider>
    </ThemeProvider>
  );
}

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <SafeAreaProvider>
      <WindowSizeProvider>
        <QueryProvider>
          <ReduxProvider store={store}>
            <AnalyticsProvider>
              <I18nProvider>
                <FontsProvider>
                  <AppThemeProvider>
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
                  </AppThemeProvider>
                </FontsProvider>
              </I18nProvider>
            </AnalyticsProvider>
          </ReduxProvider>
        </QueryProvider>
      </WindowSizeProvider>
    </SafeAreaProvider>
  );
}
