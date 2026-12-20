import { useFlag } from '@mini/core/flags';
import { Suspense } from 'react';

import { ChunkBoundary, CmsPageScreen, PageSkeleton } from '@/features/cms-page';
import { CodeBuiltHomeScreen } from './CodeBuiltHomeScreen';

/** Home comes from the CMS behind `cms-home`, with the code-built screen as its fallback. */
export function HomeScreen() {
  const cmsHome = useFlag('cms-home');
  if (!cmsHome) return <CodeBuiltHomeScreen />;
  return (
    <ChunkBoundary fallback={<CodeBuiltHomeScreen />}>
      <Suspense fallback={<PageSkeleton />}>
        <CmsPageScreen slug="home" fallback={<CodeBuiltHomeScreen />} />
      </Suspense>
    </ChunkBoundary>
  );
}
