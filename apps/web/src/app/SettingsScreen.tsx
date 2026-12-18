import { AccountMenu, Dialog, LanguageSwitcher, Stack, Text, ThemeSwitcher } from '@sarwa/ui';
import { useState } from 'react';

import { useAppI18n } from '@/providers/i18n';
import { useAppTheme } from '@/providers/theme';

export function SettingsScreen() {
  const { t, locale, setLocale } = useAppI18n();
  const { preference, setPreference } = useAppTheme();
  const [signInOpen, setSignInOpen] = useState(false);

  return (
    <div className="screen-frame screen-frame--narrow">
      <Stack gap={24}>
        <Text variant="titleLg" heading={1}>
          {t('settings.title')}
        </Text>
        <section className="settings-page__section" aria-labelledby="settings-account">
          <Text variant="titleMd" heading={2} id="settings-account">
            {t('settings.account')}
          </Text>
          <AccountMenu
            accessibilityLabel={t('settings.account')}
            user={null}
            guestTitle={t('settings.guestAccount')}
            guestHint={t('settings.guestAccountHint')}
            onSignIn={() => setSignInOpen(true)}
            testID="settings-account-menu"
          />
        </section>
        <section className="settings-page__section" aria-labelledby="settings-preferences">
          <Text variant="titleMd" heading={2} id="settings-preferences">
            {t('settings.preferences')}
          </Text>
          <div className="settings-page__control">
            <span className="settings-page__control-label">{t('settings.language')}</span>
            <LanguageSwitcher
              accessibilityLabel={t('settings.language')}
              value={locale}
              onChange={(next) => void setLocale(next)}
              testID="settings-language"
            />
          </div>
          <div className="settings-page__control">
            <span className="settings-page__control-label">{t('settings.theme.label')}</span>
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
          </div>
        </section>
        <section className="settings-page__section" aria-labelledby="settings-about">
          <Text variant="titleMd" heading={2} id="settings-about">
            {t('settings.about')}
          </Text>
          <Text variant="label" tone="secondary">
            {t('common.disclaimer')}
          </Text>
          <Text variant="caption" tone="muted">
            {t('settings.version', { version: '0.1.0', build: 'web' })}
          </Text>
        </section>
      </Stack>
      <Dialog
        open={signInOpen}
        onClose={() => setSignInOpen(false)}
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
