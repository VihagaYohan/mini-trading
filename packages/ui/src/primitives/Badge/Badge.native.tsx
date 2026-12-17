import type { Theme } from '@sarwa/tokens';
import { View } from 'react-native';
import { alpha, TINT } from '../../internal/alpha';
import { useTheme } from '../../theme/ThemeProvider.native';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { badgeTones, type BadgeProps, type BadgeTone } from './Badge.types';

const background = (color: Theme['color']): Record<BadgeTone, string> => ({
  neutral: color.borderSubtle,
  success: alpha(color.statusSuccess, TINT),
  warning: alpha(color.statusWarning, TINT),
  danger: alpha(color.statusDanger, TINT),
  info: alpha(color.statusInfo, TINT),
  outline: 'transparent',
});

export function Badge({ label, tone = 'neutral', icon, testID }: BadgeProps) {
  const { theme } = useTheme();
  return (
    <View
      testID={testID}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: theme.space[4],
        minHeight: theme.space[24],
        paddingHorizontal: theme.space[8],
        borderRadius: theme.radius.full,
        borderWidth: 1,
        borderColor: tone === 'outline' ? theme.color.borderStrong : 'transparent',
        backgroundColor: background(theme.color)[tone],
      }}
    >
      {icon && <Icon name={icon} size="sm" tone={badgeTones[tone]} />}
      <Text variant="caption" weight="semibold" tone={badgeTones[tone]}>
        {label}
      </Text>
    </View>
  );
}
