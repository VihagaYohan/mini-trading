import { quotesReducer } from '@mini/core/market';
import { ThemeProvider } from '@sarwa/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { configureStore } from '@reduxjs/toolkit';
import { Provider as ReduxProvider } from 'react-redux';
import { useMemo, type PropsWithChildren } from 'react';

import { AnalyticsProvider } from './analytics';
import { I18nProvider, useAppI18n } from './i18n';
import { MarketProvider } from './market';
import { PageProvider } from './page';
import { SocketProvider } from './socket';
import { AppThemeProvider, useAppTheme } from './theme';
import { WatchlistProvider } from './watchlist';
import { WindowSizeProvider } from './window-size';

const queryClient = new QueryClient();
const store = configureStore({ reducer: { quotes: quotesReducer } });

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <WindowSizeProvider>
      <QueryClientProvider client={queryClient}>
        <ReduxProvider store={store}>
          <AnalyticsProvider>
            <I18nProvider>
              <ThemedProviders>{children}</ThemedProviders>
            </I18nProvider>
          </AnalyticsProvider>
        </ReduxProvider>
      </QueryClientProvider>
    </WindowSizeProvider>
  );
}

function ThemedProviders({ children }: PropsWithChildren) {
  return (
    <AppThemeProvider>
      <ThemeBridge>
        <MarketProvider>
          <PageProvider>
            <WatchlistProvider>
              <SocketProvider>{children}</SocketProvider>
            </WatchlistProvider>
          </PageProvider>
        </MarketProvider>
      </ThemeBridge>
    </AppThemeProvider>
  );
}

function ThemeBridge({ children }: PropsWithChildren) {
  const { theme } = useAppTheme();
  const { locale } = useAppI18n();
  const value = useMemo(() => ({ theme, locale }), [locale, theme]);
  return (
    <ThemeProvider theme={value.theme} language={value.locale}>
      {children}
    </ThemeProvider>
  );
}
