import { useState } from 'react';
import { Image, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider.native';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { avatarSizes, initialsOf, type AvatarProps } from './Avatar.types';

export function Avatar({ name, imageUrl, size = 'sm', accessibilityLabel, testID }: AvatarProps) {
  const { theme } = useTheme();
  const [failedUrl, setFailedUrl] = useState<string>();
  const pixels = avatarSizes[size];
  return (
    <View
      testID={testID}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={!accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      style={{
        width: pixels,
        height: pixels,
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderRadius: theme.radius.full,
        backgroundColor: theme.color.textPrimary,
      }}
    >
      {imageUrl && imageUrl !== failedUrl ? (
        <Image
          source={{ uri: imageUrl }}
          onError={() => setFailedUrl(imageUrl)}
          style={{ width: pixels, height: pixels }}
        />
      ) : name ? (
        <Text variant={size === 'md' ? 'bodyLg' : 'bodyMd'} weight="semibold" tone="inverse">
          {initialsOf(name)}
        </Text>
      ) : (
        <Icon name="user" tone="inverse" />
      )}
    </View>
  );
}
