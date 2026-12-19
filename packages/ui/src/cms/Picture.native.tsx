import { useState } from 'react';
import { Image } from 'react-native';
import { useTheme } from '../theme/ThemeProvider.native';
import { PICTURE_ASPECT_RATIO, type PictureProps } from './Picture.types';

/** Holds its shape while it loads, and is gone without a trace if it fails. */
export function Picture({ url, alt, fallback = null, testID }: PictureProps) {
  const { theme } = useTheme();
  // The address that failed: a new one from a live publish is tried again.
  const [failedUrl, setFailedUrl] = useState<string>();
  if (failedUrl === url) return fallback;
  return (
    <Image
      source={{ uri: url }}
      testID={testID}
      accessible={Boolean(alt)}
      accessibilityRole={alt ? 'image' : undefined}
      accessibilityLabel={alt || undefined}
      onError={() => setFailedUrl(url)}
      resizeMode="cover"
      style={{
        width: '100%',
        aspectRatio: PICTURE_ASPECT_RATIO,
        borderRadius: theme.radius.md,
        backgroundColor: theme.color.bgCanvas,
      }}
    />
  );
}
