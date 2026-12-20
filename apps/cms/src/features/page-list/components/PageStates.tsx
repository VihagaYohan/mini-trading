import { ApiError } from '@mini/core/auth';
import { ErrorState, Skeleton, Stack } from '@sarwa/ui';

export function PageLoading() {
  return (
    <div className="cms-page-frame cms-pages" role="status" aria-label="Loading pages">
      <Stack gap={16}>
        <Skeleton width="35%" height={32} />
        <Skeleton height={60} />
        <Skeleton height={260} />
      </Stack>
    </div>
  );
}
export function PageError({
  error,
  retry,
  onSignOut,
}: {
  error: unknown;
  retry: () => void;
  onSignOut: () => void;
}) {
  const denied = error instanceof ApiError && error.status === 403;
  return (
    <div className="cms-page-frame cms-pages">
      <ErrorState
        layout="page"
        title={denied ? "You don't have access" : 'Could not load pages'}
        body={
          denied
            ? 'Your account is not on the CMS admin allowlist.'
            : error instanceof Error
              ? error.message
              : 'Try again in a moment.'
        }
        action={{ label: 'Retry', onPress: retry }}
        secondaryAction={denied ? { label: 'Sign out', onPress: onSignOut } : undefined}
      />
    </div>
  );
}
