import type { Locale } from '@mini/core/i18n';
import {
  AccountMenu,
  Button,
  Card,
  Dialog,
  Icon,
  LANGUAGES,
  List,
  ListItem,
  Stack,
  Text,
  type ThemePreference,
} from '@sarwa/ui';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAppI18n } from '@/providers/i18n';
import { useAppTheme } from '@/providers/theme';

const THEMES: readonly ThemePreference[] = ['light', 'dark', 'system'];

/** Legal pages are CMS pages, so their text changes without a release. */
const ABOUT_PAGES = [
  { key: 'settings.privacy', slug: 'privacy-policy' },
  { key: 'settings.terms', slug: 'terms-of-use' },
  { key: 'settings.licences', slug: 'open-source-licences' },
] as const;

type Sheet = 'language' | 'theme' | 'signIn' | null;

/** `Web · Settings · 1440`: grouped rows, with the account card beside them on a computer. */
export function SettingsScreen() {
  const { t, locale, setLocale } = useAppI18n();
  const { preference, setPreference } = useAppTheme();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState<Sheet>(null);
  const close = () => setSheet(null);

  const languageName = LANGUAGES.find(({ value }) => value === locale)?.label ?? '';
  const themeName = t(`settings.theme.${preference}`);
  const chooseLanguage = (next: Locale) => {
    close();
    if (next !== locale) void setLocale(next);
  };

  const row = (setting: string, value: string, open: () => void, testID: string) => (
    <ListItem
      title={setting}
      meta={<Value text={value} chevron />}
      onPress={open}
      accessibilityLabel={t('settings.choose', { setting, value })}
      testID={testID}
    />
  );

  return (
    <div className="screen-frame">
      <Stack gap={24}>
        <Text variant="titleLg" tone="brand" heading={1}>
          {t('settings.title')}
        </Text>
        <div className="settings-page">
          <Stack gap={16}>
            <AccountMenu
              accessibilityLabel={t('settings.account')}
              // Signed-in accounts come with the auth adapter; until then everyone is a guest.
              user={null}
              guestTitle={t('settings.guestAccount')}
              guestHint={t('settings.guestAccountHint')}
              onSignIn={() => setSheet('signIn')}
              testID="settings-account-menu"
            />
            <Text variant="titleMd" heading={2}>
              {t('settings.preferences')}
            </Text>
            <List accessibilityLabel={t('settings.preferences')}>
              {row(
                t('settings.language'),
                languageName,
                () => setSheet('language'),
                'settings-language',
              )}
              {row(t('settings.theme.label'), themeName, () => setSheet('theme'), 'settings-theme')}
              <ListItem
                title={t('settings.notifications')}
                meta={<Value text={t('settings.off')} />}
                accessibilityLabel={`${t('settings.notifications')}, ${t('settings.off')}. ${t('settings.notificationsHint')}`}
                testID="settings-notifications"
              />
            </List>
            <Text variant="titleMd" heading={2}>
              {t('settings.about')}
            </Text>
            <List accessibilityLabel={t('settings.about')}>
              {ABOUT_PAGES.map(({ key, slug }) => (
                <ListItem
                  key={slug}
                  title={t(key)}
                  meta={<Icon name="forward" tone="muted" size="sm" />}
                  href={`/page/${slug}`}
                  onPress={() => navigate(`/page/${slug}`)}
                  accessibilityLabel={t(key)}
                  testID={`settings-${slug}`}
                />
              ))}
            </List>
            <Stack gap={4}>
              <Text variant="label" tone="secondary" testID="settings-version">
                {t('settings.appVersion', { version: '0.1.0', build: 'web' })}
              </Text>
              <Text variant="caption" tone="muted">
                {t('common.disclaimer')}
              </Text>
            </Stack>
          </Stack>
          <Card testID="settings-account-card">
            <Stack gap={12}>
              <Text variant="titleMd" heading={2}>
                {t('settings.account')}
              </Text>
              <Text variant="label" tone="secondary">
                {t('auth.benefitTitle')}
              </Text>
              <div>
                <Button
                  label={t('auth.signIn')}
                  onPress={() => setSheet('signIn')}
                  testID="settings-sign-in"
                />
              </div>
            </Stack>
          </Card>
        </div>
      </Stack>
      <Dialog
        open={sheet === 'language'}
        onClose={close}
        closeLabel={t('common.close')}
        title={t('settings.language')}
        icon="language"
        testID="settings-language-sheet"
      >
        <List accessibilityLabel={t('settings.language')}>
          {LANGUAGES.map(({ value, label }) => (
            <ListItem
              key={value}
              title={label}
              selected={value === locale}
              meta={value === locale ? <Icon name="success" tone="brand" /> : undefined}
              onPress={() => chooseLanguage(value)}
              accessibilityLabel={label}
              testID={`settings-language-${value}`}
            />
          ))}
        </List>
      </Dialog>
      <Dialog
        open={sheet === 'theme'}
        onClose={close}
        closeLabel={t('common.close')}
        title={t('settings.theme.label')}
        icon={preference === 'dark' ? 'moon' : preference === 'light' ? 'sun' : 'monitor'}
        testID="settings-theme-sheet"
      >
        <Stack gap={16}>
          <Text tone="secondary">{t('settings.theme.systemHint')}</Text>
          <List accessibilityLabel={t('settings.theme.label')}>
            {THEMES.map((value) => (
              <ListItem
                key={value}
                title={t(`settings.theme.${value}`)}
                selected={value === preference}
                meta={value === preference ? <Icon name="success" tone="brand" /> : undefined}
                onPress={() => {
                  setPreference(value);
                  close();
                }}
                accessibilityLabel={t(`settings.theme.${value}`)}
                testID={`settings-theme-${value}`}
              />
            ))}
          </List>
        </Stack>
      </Dialog>
      <Dialog
        open={sheet === 'signIn'}
        onClose={close}
        closeLabel={t('common.close')}
        title={t('auth.signInTitle')}
      >
        <Stack gap={12}>
          <Text variant="label" tone="secondary">
            {t('auth.benefitBody')}
          </Text>
          <Text variant="caption" tone="muted">
            {t('common.comingSoon')}
          </Text>
        </Stack>
      </Dialog>
    </div>
  );
}

function Value({ text, chevron = false }: { text: string; chevron?: boolean }) {
  return (
    <Stack direction="row" align="center" gap={4}>
      <Text variant="label" tone="muted">
        {text}
      </Text>
      {chevron && <Icon name="forward" tone="muted" size="sm" />}
    </Stack>
  );
}
