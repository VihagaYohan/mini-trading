import type { ReactNode } from 'react';

export interface PictureProps {
  url: string;
  /** Translated. Empty for an image that only decorates. */
  alt: string;
  /** Shown in its place when the image cannot be loaded. Default: nothing. */
  fallback?: ReactNode;
  testID?: string;
}

/** CMS images keep this shape while they load, so nothing below them moves on a slow network. */
export const PICTURE_ASPECT_RATIO = 16 / 9;
