import { Card, Skeleton, Stack } from '@sarwa/ui';

export function LoadingPage() {
  return (
    <div className="cms-auth-page">
      <Card variant="raised" padding={24}>
        <Stack gap={20} align="center">
          <Skeleton shape="circle" width={52} />
          <Skeleton width={220} />
          <Skeleton width={280} />
        </Stack>
      </Card>
    </div>
  );
}
