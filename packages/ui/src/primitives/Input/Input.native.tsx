import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useAnnounce } from '../../internal/useAnnounce';
import { touchTarget } from '../../theme/layout';
import { useTheme } from '../../theme/ThemeProvider.native';
import { textStyles } from '../../theme/typography';
import { Icon } from '../Icon';
import { Text } from '../Text';
import type { InputProps } from './Input.types';

const KEYBOARD = {
  text: 'text',
  search: 'search',
  email: 'email',
  number: 'decimal',
  password: 'text',
} as const;
const AUTOFILL = {
  text: 'off',
  search: 'off',
  email: 'email',
  number: 'off',
  password: 'current-password',
} as const;

export function Input({
  label,
  hideLabel,
  value,
  onChange,
  onSubmit,
  type = 'text',
  placeholder,
  hint,
  error,
  icon = type === 'search' ? 'search' : undefined,
  disabled = false,
  maxLength,
  ltr = type === 'email' || type === 'number' || type === 'password',
  clearLabel,
  testID,
}: InputProps) {
  const { theme, scheme, language } = useTheme();
  const { color, space } = theme;
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const message = error ?? hint;
  useAnnounce(error);
  const border = error ? color.statusDanger : focused ? color.borderFocus : color.borderStrong;

  return (
    <View style={{ gap: space[4] }}>
      {!hideLabel && (
        // The field itself has the label, so it is not read twice.
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text variant="label" weight="medium" tone="secondary">
            {label}
          </Text>
        </View>
      )}
      <View
        style={[
          styles.field,
          {
            gap: space[8],
            paddingHorizontal: space[12],
            borderRadius: theme.radius.md,
            borderColor: border,
            backgroundColor: disabled ? color.borderSubtle : color.bgSurface,
            // Like the ring on the web: thicker, without moving the text.
            ...(focused && { boxShadow: `0px 0px 0px 2px ${border}` }),
          },
        ]}
      >
        {icon && <Icon name={icon} tone="muted" />}
        <TextInput
          ref={input}
          testID={testID}
          value={value}
          onChangeText={onChange}
          onSubmitEditing={onSubmit}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          editable={!disabled}
          maxLength={maxLength}
          placeholder={placeholder}
          placeholderTextColor={color.textMuted}
          // The iOS keyboard follows the app's theme, not the device's.
          keyboardAppearance={scheme}
          accessibilityLabel={label}
          // Native has no "invalid" state, so the message is part of the field.
          accessibilityHint={message}
          accessibilityState={{ disabled }}
          inputMode={KEYBOARD[type]}
          returnKeyType={type === 'search' ? 'search' : 'done'}
          autoCapitalize={type === 'text' ? 'sentences' : 'none'}
          autoCorrect={type === 'text'}
          autoComplete={AUTOFILL[type]}
          secureTextEntry={type === 'password'}
          style={[
            styles.input,
            {
              color: disabled ? color.textMuted : color.textPrimary,
              fontSize: theme.fontSize[textStyles.bodyMd.size],
              fontFamily: theme.fontFamily[language === 'ar' ? 'bodyArabic' : 'body'],
              // React Native does not turn the text of inputs around by itself.
              textAlign: language === 'ar' ? 'right' : 'left',
              writingDirection: language === 'ar' && !ltr ? 'rtl' : 'ltr',
            },
          ]}
        />
        {clearLabel && value !== '' && !disabled && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={clearLabel}
            onPress={() => {
              onChange('');
              input.current?.focus();
            }}
            style={[styles.clear, { marginEnd: -space[12] }]}
          >
            <Icon name="close" tone="muted" />
          </Pressable>
        )}
      </View>
      <View accessibilityLiveRegion="polite">
        {message && (
          <Text variant="caption" tone={error ? 'danger' : 'muted'}>
            {message}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderWidth: 1 },
  input: { flex: 1, minWidth: 0, minHeight: touchTarget, padding: 0 },
  clear: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
