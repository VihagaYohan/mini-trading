import type { Locale } from '@mini/core/i18n';
import { AccountMenu, Icon, LANGUAGES, List, ListItem, PageHeader, Stack, Text } from '@sarwa/ui';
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
import { ChoiceSheet } from './components/ChoiceSheet';
import { SettingValue } from './components/SettingValue';
import { ABOUT_PAGES, THEMES } from './constants';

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
      meta={<SettingValue text={value} chevron />}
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
              meta={<SettingValue text={t('settings.off')} />}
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

      <ChoiceSheet
        open={sheet === 'language'}
        onClose={close}
        title={t('settings.language')}
        icon="language"
        hint={t('settings.languageRestart')}
        options={LANGUAGES}
        value={locale}
        onChoose={(next) => void changeLanguage(next)}
        testID="settings-language"
      />
      <ChoiceSheet
        open={sheet === 'theme'}
        onClose={close}
        title={t('settings.theme.label')}
        icon={preference === 'dark' ? 'moon' : preference === 'light' ? 'sun' : 'monitor'}
        hint={t('settings.theme.systemHint')}
        options={THEMES.map((value) => ({ value, label: t(`settings.theme.${value}`) }))}
        value={preference}
        onChoose={(value) => {
          setPreference(value);
          close();
        }}
        testID="settings-theme"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
});
