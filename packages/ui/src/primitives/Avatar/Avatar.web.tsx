import { useState } from 'react';
import { cva, cn } from '../../internal/shadcn';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { avatarSizes, initialsOf, type AvatarProps } from './Avatar.types';

const avatarVariants = cva(
  'ui:flex ui:shrink-0 ui:items-center ui:justify-center ui:overflow-hidden ui:rounded-full ui:bg-text-primary',
);

export function Avatar({ name, imageUrl, size = 'sm', accessibilityLabel, testID }: AvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const pixels = avatarSizes[size];
  return (
    <span
      data-testid={testID}
      role={accessibilityLabel ? 'img' : undefined}
      aria-label={accessibilityLabel}
      aria-hidden={accessibilityLabel ? undefined : true}
      className={cn(avatarVariants())}
      style={{ width: pixels, height: pixels }}
    >
      {imageUrl && imageUrl !== failedUrl ? (
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          onError={() => setFailedUrl(imageUrl)}
          className="ui:size-full ui:object-cover"
        />
      ) : name ? (
        <Text variant={size === 'md' ? 'bodyLg' : 'bodyMd'} weight="semibold" tone="inverse">
          {initialsOf(name)}
        </Text>
      ) : (
        <Icon name="user" tone="inverse" />
      )}
    </span>
  );
}
