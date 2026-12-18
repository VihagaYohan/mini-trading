import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { touchTarget } from '../../theme/layout';
import { useTheme } from '../../theme/ThemeProvider.native';
import { Text } from '../Text';
import type { SegmentedControlProps } from './SegmentedControl.types';

export function SegmentedControl<Value extends string>({
  accessibilityLabel,
  options,
  value,
  onChange,
  disabled = false,
  testID,
}: SegmentedControlProps<Value>) {
  const { theme } = useTheme();
  const { color, radius, space } = theme;
  return (
    <ScrollView
      horizontal
      testID={testID}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      showsHorizontalScrollIndicator={false}
      style={{
        flexGrow: 0,
        borderWidth: 1,
        borderColor: color.borderSubtle,
        borderRadius: radius.md,
        backgroundColor: color.bgSurface,
      }}
      contentContainerStyle={styles.content}
    >
      {options.map((option) => {
        const selected = option.value === value;
        const selectedColor = disabled ? color.borderSubtle : color.brandPrimary;
        return (
          <Pressable
            key={option.value}
            disabled={disabled}
            onPress={() => {
              if (!selected) onChange(option.value);
            }}
            accessibilityRole="radio"
            // VoiceOver pronounces "العربية" with an Arabic voice.
            accessibilityLanguage={option.lang}
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            accessibilityState={{ checked: selected, disabled }}
            style={({ pressed }) => [
              styles.segment,
              { paddingHorizontal: space[12], borderRadius: radius.md },
              pressed && { backgroundColor: color.borderSubtle },
              selected && { backgroundColor: selectedColor },
            ]}
          >
            <Text
              variant="label"
              weight="semibold"
              align="center"
              lines={1}
              tone={disabled ? 'muted' : selected ? 'onBrand' : 'secondary'}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Fills the control when there is room, and scrolls when there is not.
  content: { flexGrow: 1 },
  segment: {
    flexGrow: 1,
    minWidth: touchTarget,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
