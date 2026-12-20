import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AppShell } from './AppShell';
import { CmsPageRoute, HomeScreen } from './HomeScreen';
import { StockDetailScreen } from './StockDetailScreen';
import { MarketsScreen } from './MarketsScreen';
import { SettingsScreen } from './SettingsScreen';
import { WatchlistScreen } from './WatchlistScreen';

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
