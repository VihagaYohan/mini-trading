import { adaptiveNavigationOf } from '@mini/core/shell';
import { useSizeClass } from '@mini/core/size';
import {
  Button,
  Icon,
  IconButton,
  Input,
  LANGUAGES,
  Sidebar,
  SidebarSelect,
  TabBar,
  Text,
  type ThemePreference,
} from '@sarwa/ui';
import { useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

import { SignInDialog } from '@/features/auth';
import { useAuthState } from '@/providers/auth';
import { useAppI18n } from '@/providers/i18n';
import { useAppTheme } from '@/providers/theme';

import { navigationItems, navKeyForPath, ROUTES, type NavKey } from '../navigation';
import './shell.css';

const THEMES: readonly ThemePreference[] = ['light', 'dark', 'system'];

export function AppShell() {
  const sizeClass = useSizeClass();
  const { surface } = adaptiveNavigationOf(sizeClass);
  const { t, locale, setLocale } = useAppI18n();
  const { preference, setPreference } = useAppTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const { user } = useAuthState();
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
        <div className="web-shell__sidebar">
          <Sidebar
            accessibilityLabel={t('nav.main')}
            appName={t('common.appName')}
            items={items}
            onSelect={select}
            selected={selected}
            testID="web-sidebar"
            variant={surface === 'sidebar' ? 'web' : 'rail'}
            // `Web · Markets · 1440`: language, theme and account at the bottom.
            footer={
              <>
                <SidebarSelect
                  icon="language"
                  accessibilityLabel={t('settings.language')}
                  value={locale}
                  options={LANGUAGES}
                  onChange={(next) => void setLocale(next)}
                  testID="web-sidebar-language"
                />
                <SidebarSelect<ThemePreference>
                  icon={preference === 'dark' ? 'moon' : preference === 'light' ? 'sun' : 'monitor'}
                  accessibilityLabel={t('settings.theme.label')}
                  value={preference}
                  options={THEMES.map((value) => ({ value, label: t(`settings.theme.${value}`) }))}
                  onChange={setPreference}
                  testID="web-sidebar-theme"
                />
                <SidebarSelect
                  icon="user"
                  accessibilityLabel={t('settings.account')}
                  value="account"
                  options={[
                    { value: 'account', label: user?.name ?? t('auth.guest') },
                    { value: 'settings', label: t('nav.settings') },
                  ]}
                  onChange={(next) => next === 'settings' && navigate(ROUTES.settings)}
                  testID="web-sidebar-account"
                />
              </>
            }
          />
        </div>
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
            <span className="web-shell__market-status">
              <span className="web-shell__market-dot" aria-hidden="true" />
              <Text variant="caption" tone="muted">
                {t('common.simulatedMarket')}
              </Text>
            </span>
            {user ? (
              <Button
                label={user.name}
                variant="secondary"
                icon="user"
                onPress={() => navigate(ROUTES.settings)}
                testID="web-account"
              />
            ) : (
              <Button
                label={t('auth.signIn')}
                variant="primary"
                onPress={() => setSigningIn(true)}
                testID="web-sign-in"
              />
            )}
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
      <SignInDialog open={signingIn} onClose={() => setSigningIn(false)} />
    </div>
  );
}
