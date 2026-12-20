import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { CmsPageRoute } from '@/features/cms-page';
import { HomeScreen } from '@/features/home';
import { MarketsScreen } from '@/features/markets';
import { SettingsScreen } from '@/features/settings';
import { StockDetailScreen } from '@/features/stock-detail';
import { WatchlistScreen } from '@/features/watchlist';
import { AppShell } from './shell/AppShell';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomeScreen />} />
          <Route path="markets" element={<MarketsScreen />} />
          <Route path="markets/:symbol" element={<MarketsScreen />} />
          <Route path="stocks/:symbol" element={<StockDetailScreen />} />
          <Route path="watchlist" element={<WatchlistScreen />} />
          <Route path="watchlist/:symbol" element={<WatchlistScreen />} />
          <Route path="settings" element={<SettingsScreen />} />
          <Route path="page/:slug" element={<CmsPageRoute />} />
          <Route path="*" element={<Navigate replace to="/" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
