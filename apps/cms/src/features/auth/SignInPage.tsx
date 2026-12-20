import { Button, Card, GoogleSignInButton, Icon, Input, Stack, Text } from '@sarwa/ui';
import { useState } from 'react';
import { loadGoogleIdentity } from '@/auth';
import { cmsConfig } from '@/config';
import { ApiError, type AuthClient } from '@mini/core/auth';

/** Google sign-in, and the local admin sign-in when the API allows it (with a password on a demo). */
export function SignInPage({ auth }: { auth: AuthClient }) {
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [password, setPassword] = useState('');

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
      await auth.signInLocal(password || undefined);
    } catch (error) {
      // A site missing from CORS_ORIGINS fails in the browser's preflight, before any 401.
      if (error instanceof ApiError && error.status === 401)
        setProblem('Wrong admin password. It is not your email: ask whoever deployed the API.');
      else if (error instanceof ApiError && error.status === 429)
        setProblem('Too many wrong passwords. Try again in a minute.');
      else setProblem(error instanceof Error ? error.message : 'Local sign-in failed.');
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
            <Stack gap={12}>
              <Input
                type="password"
                label="Admin password"
                {...(import.meta.env.DEV && { hint: 'Not needed in local development.' })}
                value={password}
                onChange={setPassword}
                onSubmit={() => void signInLocal()}
              />
              <Button
                label="Continue as admin"
                onPress={() => void signInLocal()}
                loading={loading}
              />
            </Stack>
          )}
          {!cmsConfig.googleClientId && !cmsConfig.localAuthEnabled && (
            <Text tone="secondary" align="center">
              Configure Google sign-in or enable the local admin sign-in.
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
