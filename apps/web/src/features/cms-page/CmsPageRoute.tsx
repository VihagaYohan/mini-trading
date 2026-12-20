import { lazy, Suspense } from 'react';
import { useParams } from 'react-router-dom';

import { ChunkBoundary, ChunkFailed } from './ChunkBoundary';
import { PageSkeleton } from './PageFrame';

/** The CMS renderer is its own chunk: the code-built screens never download it. */
export const CmsPageScreen = lazy(() =>
  import('./CmsPageScreen').then((module) => ({ default: module.CmsPageScreen })),
);

/** `/page/:slug`: a CMS page that a section's action opens. */
export function CmsPageRoute() {
  const { slug = 'home' } = useParams();
  return (
    <ChunkBoundary key={slug} fallback={<ChunkFailed />}>
      <Suspense fallback={<PageSkeleton />}>
        <CmsPageScreen slug={slug} />
      </Suspense>
    </ChunkBoundary>
  );
}
