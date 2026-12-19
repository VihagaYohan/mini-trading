import { adaptiveNavigationOf } from '@mini/core/shell';
import { useSizeClass } from '@mini/core/size';
import { Icon, IconButton, Input, Sidebar, TabBar, Text } from '@sarwa/ui';
import { useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

import { useAppI18n } from '@/providers/i18n';

import { navigationItems, navKeyForPath, ROUTES, type NavKey } from './navigation';

export function AppShell() {
  const sizeClass = useSizeClass();
  const { surface } = adaptiveNavigationOf(sizeClass);
  const { t } = useAppI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const items = useMemo(() => navigationItems(t), [t]);
  const selected = navKeyForPath(location.pathname);

  const select = (key: NavKey) => {
    // By path, not by key: a CMS page counts as Home, and Home must still lead back to `/`.
    if (location.pathname !== ROUTES[key]) navigate(ROUTES[key]);
  };

  return (
    <div className="web-shell">
      <a className="skip-link" href="#main-content">
        {t('nav.skipToContent')}
      </a>
      {surface !== 'tabs' && (
        <Sidebar
          accessibilityLabel={t('nav.main')}
          appName={t('common.appName')}
          items={items}
          onSelect={select}
          selected={selected}
          testID="web-sidebar"
          variant={surface === 'sidebar' ? 'full' : 'rail'}
        />
      )}
      <div className="web-shell__content">
        <header className="web-shell__topbar">
          <div className="web-shell__mobile-brand">
            <Icon name="leaf" tone="brand" size="md" />
            <span>{t('common.appName')}</span>
          </div>
          <div className="web-shell__desktop-search">
            <Input
              label={t('markets.search.placeholder')}
              hideLabel
              type="search"
              icon="search"
              value={search}
              onChange={setSearch}
              onSubmit={() => navigate(`/markets?query=${encodeURIComponent(search)}`)}
              placeholder={t('markets.search.placeholder')}
              clearLabel={t('markets.search.clear')}
            />
          </div>
          <div className="web-shell__topbar-spacer" />
          <div className="web-shell__desktop-actions">
            <Text variant="label" tone="secondary">
              {t('auth.guest')}
            </Text>
          </div>
          <div className="web-shell__mobile-actions">
            <IconButton
              icon="search"
              accessibilityLabel={t('markets.search.placeholder')}
              onPress={() => navigate('/markets')}
            />
            <IconButton
              icon="user"
              accessibilityLabel={t('settings.account')}
              onPress={() => navigate('/settings')}
            />
          </div>
        </header>
        <main id="main-content" className="web-shell__main">
          <div className="web-shell__page">
            <Outlet />
          </div>
        </main>
        {surface === 'tabs' && (
          <div className="web-shell__bottom-nav">
            <TabBar
              accessibilityLabel={t('nav.main')}
              items={items}
              onSelect={select}
              selected={selected}
              testID="web-tabs"
            />
          </div>
        )}
      </div>
    </div>
  );
}
