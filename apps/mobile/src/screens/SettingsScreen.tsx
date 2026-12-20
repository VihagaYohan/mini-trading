import type { Locale } from '@mini/core/i18n';
import {
  AccountMenu,
  Dialog,
  Icon,
  LANGUAGES,
  List,
  ListItem,
  PageHeader,
  Stack,
  Text,
  type ThemePreference,
} from '@sarwa/ui';
import * as Application from 'expo-application';
import { useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { syncLayoutDirection } from '@/providers/direction';
import { useAppI18n } from '@/providers/i18n';
import { useAppTheme } from '@/providers/theme';
import { SCREEN_EDGES } from '@/shell/edges';
import { useScreenPadding } from '@/shell/screen-padding';

const THEMES: readonly ThemePreference[] = ['light', 'dark', 'system'];

/** Legal pages are CMS pages, so their text changes without a release. */
const ABOUT_PAGES = [
  { key: 'settings.privacy', slug: 'privacy-policy' },
  { key: 'settings.terms', slug: 'terms-of-use' },
  { key: 'settings.licences', slug: 'open-source-licences' },
] as const;

type Sheet = 'language' | 'theme' | null;

/** `Settings · 390`: account, then grouped rows for preferences and about. */
export function SettingsScreen() {
  const { t, locale, setLocale } = useAppI18n();
  const { preference, setPreference } = useAppTheme();
  const router = useRouter();
  const padding = useScreenPadding();
  const [sheet, setSheet] = useState<Sheet>(null);
  const close = useCallback(() => setSheet(null), []);

  // English and Arabic run in opposite directions: the layout flips with one reload.
  const changeLanguage = useCallback(
    async (next: Locale) => {
      setSheet(null);
      if (next === locale) return;
      await setLocale(next);
      syncLayoutDirection(next);
    },
    [locale, setLocale],
  );

  const languageName = LANGUAGES.find(({ value }) => value === locale)?.label ?? '';
  const themeName = t(`settings.theme.${preference}`);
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
    <SafeAreaView style={styles.safeArea} edges={SCREEN_EDGES}>
      <ScrollView style={styles.scroll} contentContainerStyle={padding}>
        <Stack gap={16}>
          <PageHeader title={t('settings.title')} />
          <AccountMenu
            accessibilityLabel={t('settings.account')}
            // Signed-in accounts come with the auth adapter; until then everyone is a guest.
            user={null}
            guestTitle={t('settings.guestAccount')}
            guestHint={t('settings.guestAccountHint')}
            onSignIn={() => router.push('/sign-in')}
            testID="settings-account"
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
                onPress={() => router.push(`/page/${slug}` as Href)}
                accessibilityLabel={t(key)}
                testID={`settings-${slug}`}
              />
            ))}
          </List>
          <Stack gap={4}>
            <Text variant="label" tone="secondary" testID="settings-version">
              {t('settings.appVersion', {
                version: Application.nativeApplicationVersion ?? '',
                build: Application.nativeBuildVersion ?? '',
              })}
            </Text>
            <Text variant="caption" tone="muted">
              {t('common.disclaimer')}
            </Text>
          </Stack>
        </Stack>
      </ScrollView>

      {/* `Account sheets · Language`: each choice with a check on the current one. */}
      <Dialog
        open={sheet === 'language'}
        onClose={close}
        closeLabel={t('common.close')}
        title={t('settings.language')}
        icon="language"
        testID="settings-language-sheet"
      >
        <Stack gap={16}>
          <Text tone="secondary">{t('settings.languageRestart')}</Text>
          <List accessibilityLabel={t('settings.language')}>
            {LANGUAGES.map(({ value, label }) => (
              <ListItem
                key={value}
                title={label}
                selected={value === locale}
                meta={value === locale ? <Icon name="success" tone="brand" /> : undefined}
                onPress={() => void changeLanguage(value)}
                accessibilityLabel={label}
                testID={`settings-language-${value}`}
              />
            ))}
          </List>
        </Stack>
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
    </SafeAreaView>
  );
}

/** The current value, muted, and a chevron when the row opens a choice. */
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

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
});
