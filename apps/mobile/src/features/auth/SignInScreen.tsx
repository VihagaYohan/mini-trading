import { ApiError } from '@mini/core/auth';
import { WATCHLIST_QUERY_KEY } from '@mini/core/watchlist';
import { Button, Card, IconButton, Input, Stack, Text, useToast } from '@sarwa/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { appConfig } from '@/config';
import { useAnalytics } from '@/providers/analytics';
import { useAppI18n } from '@/providers/i18n';
import { useAuth } from '@/providers/session';
import { useWatchlistClient } from '@/providers/watchlist';
import { useScreenPadding } from '@/shell/screen-padding';

interface SignInScreenProps {
  /** Default: the build's demo account. `null` hides it. */
  demoAccount?: { email: string; password: string } | null | undefined;
}

/**
 * Email and password sign-in, with the shared demo account for reviewers. On success the guest
 * stars join the account, a toast says so, and the sheet closes.
 */
export function SignInScreen({ demoAccount = appConfig.demoAccount }: SignInScreenProps) {
  const { t } = useAppI18n();
  const router = useRouter();
  const padding = useScreenPadding();
  const analytics = useAnalytics();
  const auth = useAuth();
  const watchlist = useWatchlistClient();
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // The sheet can be closed while a sign-in is still running.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    analytics.track('screen_viewed', { screen: 'sign_in' });
    return () => {
      mounted.current = false;
    };
  }, [analytics]);

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  async function signIn() {
    if (busy) return;
    if (!email.trim() || !password) {
      setProblem(t('auth.wrongCredentials'));
      return;
    }
    setProblem(null);
    setBusy(true);
    try {
      await auth.signInDemo(email.trim(), password);
    } catch (error) {
      const status = error instanceof ApiError ? error.status : undefined;
      if (!mounted.current) return;
      setProblem(
        status === 401
          ? t('auth.wrongCredentials')
          : status === 429
            ? t('auth.tooManyAttempts')
            : t('auth.unavailable'),
      );
      setBusy(false);
      return;
    }
    // Stars saved as a guest join the account. The account list still loads if this fails.
    const added = await watchlist
      .mergeGuestWatchlist()
      .then(({ added: count }) => count)
      .catch(() => 0);
    void queryClient.invalidateQueries({ queryKey: WATCHLIST_QUERY_KEY });
    const name = auth.getState().user?.name ?? email.trim();
    const signedIn = t('auth.signedInAs', { name });
    showToast({
      message: added > 0 ? `${signedIn}. ${t('auth.merged', { count: added })}` : signedIn,
    });
    if (!mounted.current) return;
    setBusy(false);
    setPassword('');
    close();
  }

  return (
    <SafeAreaView style={styles.safeArea} testID="sign-in-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={padding}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Stack gap={20}>
          <Stack direction="row" justify="between" align="center" gap={12}>
            <Stack grow>
              <Text variant="titleLg" tone="brand" heading={1}>
                {t('auth.signInTitle')}
              </Text>
            </Stack>
            <IconButton
              icon="close"
              accessibilityLabel={t('common.close')}
              onPress={close}
              testID="sign-in-close"
            />
          </Stack>
          <Text variant="label" tone="secondary">
            {t('auth.signInBody')}
          </Text>
          {demoAccount && (
            <Card testID="sign-in-demo">
              <Stack gap={8}>
                <Text variant="bodyMd" weight="semibold" heading={2}>
                  {t('auth.demoTitle')}
                </Text>
                <Text variant="caption" tone="secondary">
                  {t('auth.demoBody')}
                </Text>
                {(
                  [
                    ['auth.email', demoAccount.email],
                    ['auth.password', demoAccount.password],
                  ] as const
                ).map(([label, value]) => (
                  <Stack key={label} gap={2}>
                    <Text variant="caption" tone="muted">
                      {t(label)}
                    </Text>
                    <Text variant="label" ltr>
                      {value}
                    </Text>
                  </Stack>
                ))}
                <Stack direction="row">
                  <Button
                    label={t('auth.useDemo')}
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onPress={() => {
                      setEmail(demoAccount.email);
                      setPassword(demoAccount.password);
                      setProblem(null);
                    }}
                    testID="sign-in-use-demo"
                  />
                </Stack>
              </Stack>
            </Card>
          )}
          <Input
            label={t('auth.email')}
            type="email"
            value={email}
            onChange={setEmail}
            disabled={busy}
            ltr
            testID="sign-in-email"
          />
          <Input
            label={t('auth.password')}
            type="password"
            value={password}
            onChange={setPassword}
            onSubmit={() => void signIn()}
            disabled={busy}
            ltr
            {...(problem ? { error: problem } : {})}
            testID="sign-in-password"
          />
          <Stack gap={8}>
            <Button
              label={t('auth.signIn')}
              onPress={() => void signIn()}
              loading={busy}
              testID="sign-in-submit"
            />
            <Button
              label={t('auth.continueAsGuest')}
              variant="ghost"
              onPress={close}
              disabled={busy}
              testID="sign-in-guest"
            />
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
