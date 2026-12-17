import { ActivityIndicator, Pressable, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeProvider.native';
import { GOOGLE, type GoogleSignInButtonProps } from './GoogleSignInButton.types';

export function GoogleSignInButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  testID,
}: GoogleSignInButtonProps) {
  const { theme, language } = useTheme();
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 48,
        gap: theme.space[12],
        paddingHorizontal: theme.space[16],
        borderWidth: 1,
        borderColor: GOOGLE.border,
        borderRadius: theme.radius.full,
        backgroundColor: GOOGLE.background,
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
      })}
    >
      {loading ? (
        <ActivityIndicator size="small" color={GOOGLE.text} />
      ) : (
        <Svg viewBox="0 0 48 48" width={20} height={20}>
          {GOOGLE.logo.map((path) => (
            <Path key={path.fill} {...path} />
          ))}
        </Svg>
      )}
      <Text
        style={{
          color: GOOGLE.text,
          fontSize: theme.fontSize.label,
          fontWeight: 500,
          fontFamily: theme.fontFamily[language === 'ar' ? 'bodyArabic' : 'body'],
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
