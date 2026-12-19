import { Skeleton, Stack } from '@sarwa/ui';
import type { ReactNode } from 'react';

// Outside the lazy CMS chunk: the skeleton shows while that chunk loads, too.
export function Frame({ children, testID }: { children: ReactNode; testID?: string }) {
  return (
    <div className="screen-frame screen-frame--narrow" data-testid={testID}>
      <Stack gap={24}>{children}</Stack>
    </div>
  );
}

/** The shape of a page while its first copy loads, so nothing jumps when it arrives. */
export function PageSkeleton() {
  return (
    <Frame testID="cms-page-loading">
      <Skeleton width="35%" height={32} />
      <Skeleton shape="block" height={180} />
      <Skeleton shape="block" height={140} />
    </Frame>
  );
}
