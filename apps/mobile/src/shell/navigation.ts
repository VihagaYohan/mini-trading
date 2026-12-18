import type { I18n } from '@mini/core/i18n';
import type { Href } from 'expo-router';
import type { NavItem } from '@sarwa/ui';

export const NAV_KEYS = ['home', 'markets', 'watchlist', 'settings'] as const;
export type NavKey = (typeof NAV_KEYS)[number];
type RouteHref = Extract<Href, string>;

export const ROUTES: Record<NavKey, RouteHref> = {
  home: '/',
  markets: '/markets',
  watchlist: '/watchlist',
  settings: '/settings',
};

export function navKeyForPath(pathname: string): NavKey {
  if (pathname.startsWith('/markets')) return 'markets';
  if (pathname.startsWith('/watchlist')) return 'watchlist';
  if (pathname.startsWith('/settings')) return 'settings';
  return 'home';
}

export function navigationItems(t: I18n['t']): readonly NavItem<NavKey>[] {
  return [
    { key: 'home', label: t('nav.home'), icon: 'home', href: ROUTES.home },
    { key: 'markets', label: t('nav.markets'), icon: 'markets', href: ROUTES.markets },
    { key: 'watchlist', label: t('nav.watchlist'), icon: 'star', href: ROUTES.watchlist },
    { key: 'settings', label: t('nav.settings'), icon: 'settings', href: ROUTES.settings },
  ];
}
