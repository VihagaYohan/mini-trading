import { useSession } from '@mini/core/auth';
import { ErrorState } from '@sarwa/ui';
import { useCallback, useEffect, useState } from 'react';
import { cmsConfig } from '@/config';
import { auth, AppProviders } from './providers';
import { LoadingPage, SignInPage } from '@/features/auth';
import { CmsWorkspace } from './shell/CmsWorkspace';

export function App() {
  return (
    <AppProviders>
      <AuthGate />
    </AppProviders>
  );
}
function AuthGate() {
  const session = useSession(auth);
  const [problem, setProblem] = useState<string | null>(null);
  const authConfigured = Boolean(cmsConfig.googleClientId || cmsConfig.localAuthEnabled);

  const restore = useCallback(() => {
    setProblem(null);
    void auth.restore().catch((error: unknown) => {
      setProblem(error instanceof Error ? error.message : 'The CMS could not connect to the API.');
    });
  }, []);

  useEffect(() => {
    if (authConfigured) void restore();
  }, [authConfigured, restore]);

  if (!authConfigured) return <SignInPage auth={auth} />;

  if (problem) {
    return (
      <ErrorState
        layout="page"
        title="CMS unavailable"
        body={problem}
        action={{ label: 'Retry', onPress: restore }}
      />
    );
  }
  if (session.status === 'unknown') return <LoadingPage />;
  if (session.status !== 'signed_in') return <SignInPage auth={auth} />;
  return <CmsWorkspace user={session.user} />;
}
