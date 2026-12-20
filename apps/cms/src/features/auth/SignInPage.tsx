import { Button, Card, GoogleSignInButton, Icon, Stack, Text } from '@sarwa/ui';
import { useState } from 'react';
import { loadGoogleIdentity } from '@/auth';
import { cmsConfig } from '@/config';
import type { AuthClient } from '@mini/core/auth';

/** Google sign-in, and the local sign-in when the API allows it in development. */
export function SignInPage({ auth }: { auth: AuthClient }) {
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function signIn() {
    setProblem(null);
    if (!cmsConfig.googleClientId) {
      setProblem('Set VITE_GOOGLE_CLIENT_ID to enable Google sign-in for this environment.');
      return;
    }
    setLoading(true);
    try {
      await loadGoogleIdentity();
      await new Promise<void>((resolve, reject) => {
        const google = window.google;
        if (!google) return reject(new Error('Google sign-in could not be loaded.'));
        google.accounts.id.initialize({
          client_id: cmsConfig.googleClientId!,
          callback: (response) => {
            if (!response.credential) reject(new Error('Google did not return an ID token.'));
            else void auth.signIn(response.credential).then(resolve).catch(reject);
          },
        });
        google.accounts.id.prompt();
      });
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function signInLocal() {
    setProblem(null);
    setLoading(true);
    try {
      await auth.signInLocal();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Local sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="cms-auth-page">
      <Card variant="raised" padding={24}>
        <Stack gap={24} align="center">
          <div className="cms-brand-mark">
            <Icon name="leaf" size="lg" tone="onBrand" />
          </div>
          <Stack gap={8} align="center">
            <Text variant="titleLg" heading={1} align="center">
              Mini Trade CMS
            </Text>
            <Text tone="secondary" align="center">
              Manage the pages used by the trading clients.
            </Text>
          </Stack>
          {cmsConfig.googleClientId && (
            <GoogleSignInButton
              label="Sign in with Google"
              onPress={() => void signIn()}
              loading={loading}
            />
          )}
          {cmsConfig.localAuthEnabled && (
            <Button
              label="Continue as local admin"
              onPress={() => void signInLocal()}
              loading={loading}
            />
          )}
          {!cmsConfig.googleClientId && !cmsConfig.localAuthEnabled && (
            <Text tone="secondary" align="center">
              Configure Google sign-in or enable the development-only local admin mode.
            </Text>
          )}
          {problem && (
            <div role="alert">
              <Text tone="danger">{problem}</Text>
            </div>
          )}
          <Text variant="caption" tone="muted" align="center">
            Access is restricted to the configured CMS admin allowlist.
          </Text>
        </Stack>
      </Card>
    </div>
  );
}
