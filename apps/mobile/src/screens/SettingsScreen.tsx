import type { Locale } from '@mini/core/i18n';
import { AccountMenu, LanguageSwitcher, Stack, Text, ThemeSwitcher } from '@sarwa/ui';
import * as Application from 'expo-application';
import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { syncLayoutDirection } from '@/providers/direction';
import { useAppI18n } from '@/providers/i18n';
import { useAppTheme } from '@/providers/theme';
import { SCREEN_EDGES } from '@/shell/edges';
import { useScreenPadding } from '@/shell/screen-padding';

/** Account, language, theme and about, as in `Settings · 390`. */
export function SettingsScreen() {
  const { t, locale, setLocale } = useAppI18n();
  const { preference, setPreference } = useAppTheme();
  const router = useRouter();
  const padding = useScreenPadding();

  // English and Arabic run in opposite directions: the layout flips with one reload.
  const changeLanguage = useCallback(
    async (next: Locale) => {
      if (next === locale) return;
      await setLocale(next);
      syncLayoutDirection(next);
    },
    [locale, setLocale],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={SCREEN_EDGES}>
      <ScrollView style={styles.scroll} contentContainerStyle={padding}>
        <Stack gap={24}>
          <Text variant="titleLg" heading={1}>
            {t('settings.title')}
          </Text>
          <AccountMenu
            accessibilityLabel={t('settings.account')}
            // Signed-in accounts come with the auth adapter; until then everyone is a guest.
            user={null}
            guestTitle={t('settings.guestAccount')}
            guestHint={t('settings.guestAccountHint')}
            onSignIn={() => router.push('/sign-in')}
            testID="settings-account"
          />
          <Stack gap={12}>
            <Text variant="titleMd" heading={2}>
              {t('settings.preferences')}
            </Text>
            <Stack gap={8}>
              <Text variant="label">{t('settings.language')}</Text>
              <LanguageSwitcher
                accessibilityLabel={t('settings.language')}
                value={locale}
                onChange={(next) => void changeLanguage(next)}
                testID="settings-language"
              />
              <Text variant="caption" tone="muted">
                {t('settings.languageRestart')}
              </Text>
            </Stack>
            <Stack gap={8}>
              <Text variant="label">{t('settings.theme.label')}</Text>
              <ThemeSwitcher
                accessibilityLabel={t('settings.theme.label')}
                labels={{
                  light: t('settings.theme.light'),
                  dark: t('settings.theme.dark'),
                  system: t('settings.theme.system'),
                }}
                value={preference}
                onChange={setPreference}
                testID="settings-theme"
              />
              {preference === 'system' && (
                <Text variant="caption" tone="muted">
                  {t('settings.theme.systemHint')}
                </Text>
              )}
            </Stack>
          </Stack>
          <Stack gap={8}>
            <Text variant="titleMd" heading={2}>
              {t('settings.about')}
            </Text>
            <Text variant="label" tone="secondary">
              {t('common.disclaimer')}
            </Text>
            <Text variant="caption" tone="muted" testID="settings-version">
              {t('settings.version', {
                version: Application.nativeApplicationVersion ?? '',
                build: Application.nativeBuildVersion ?? '',
              })}
            </Text>
          </Stack>
        </Stack>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
});
