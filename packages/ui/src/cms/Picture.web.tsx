import { useState } from 'react';
import { PICTURE_ASPECT_RATIO, type PictureProps } from './Picture.types';

/** Lazy, decoded off the main thread, and gone without a trace if it fails to load. */
export function Picture({ url, alt, fallback = null, testID }: PictureProps) {
  // The address that failed: a new one from a live publish is tried again.
  const [failedUrl, setFailedUrl] = useState<string>();
  if (failedUrl === url) return fallback;
  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      decoding="async"
      data-testid={testID}
      onError={() => setFailedUrl(url)}
      style={{ aspectRatio: PICTURE_ASPECT_RATIO }}
      className="ui:block ui:w-full ui:rounded-md ui:bg-bg-canvas ui:object-cover"
    />
  );
}
