import { ApiError } from '@mini/core/auth';
import { WATCHLIST_QUERY_KEY } from '@mini/core/watchlist';
import { Button, Card, Dialog, Input, Stack, Text } from '@sarwa/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { appConfig } from '@/config';
import { useAuth } from '@/providers/auth';
import { useAppI18n } from '@/providers/i18n';
import { useWatchlistClient } from '@/providers/watchlist';

interface SignInDialogProps {
  open: boolean;
  onClose: () => void;
  /** Default: the build's demo account. `null` hides it. */
  demoAccount?: { email: string; password: string } | null | undefined;
}

/** Email and password sign-in, with the shared demo account for reviewers. */
export function SignInDialog({
  open,
  onClose,
  demoAccount = appConfig.demoAccount,
}: SignInDialogProps) {
  const { t } = useAppI18n();
  const auth = useAuth();
  const watchlist = useWatchlistClient();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function signIn() {
    if (busy) return;
    if (!email.trim() || !password) {
      setProblem(t('auth.wrongCredentials'));
      return;
    }
    setProblem(null);
    setBusy(true);
    try {
      await auth.signInDemo(email, password);
    } catch (error) {
      const status = error instanceof ApiError ? error.status : undefined;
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
    await watchlist.mergeGuestWatchlist().catch(() => undefined);
    void queryClient.invalidateQueries({ queryKey: WATCHLIST_QUERY_KEY });
    setBusy(false);
    setPassword('');
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      closeLabel={t('common.close')}
      title={t('auth.signInTitle')}
      testID="sign-in-dialog"
      actions={
        <Button
          label={t('auth.signIn')}
          onPress={() => void signIn()}
          loading={busy}
          testID="sign-in-submit"
        />
      }
    >
      <Stack gap={16}>
        <Text variant="label" tone="secondary">
          {t('auth.signInBody')}
        </Text>
        {demoAccount && (
          <Card testID="sign-in-demo">
            <Stack gap={8}>
              <Text variant="bodyMd" weight="semibold" heading={3}>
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
              <div>
                <Button
                  label={t('auth.useDemo')}
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    setEmail(demoAccount.email);
                    setPassword(demoAccount.password);
                    setProblem(null);
                  }}
                  testID="sign-in-use-demo"
                />
              </div>
            </Stack>
          </Card>
        )}
        <Input
          label={t('auth.email')}
          type="email"
          value={email}
          onChange={setEmail}
          onSubmit={() => void signIn()}
          ltr
          testID="sign-in-email"
        />
        <Input
          label={t('auth.password')}
          type="password"
          value={password}
          onChange={setPassword}
          onSubmit={() => void signIn()}
          ltr
          {...(problem ? { error: problem } : {})}
          testID="sign-in-password"
        />
      </Stack>
    </Dialog>
  );
}
