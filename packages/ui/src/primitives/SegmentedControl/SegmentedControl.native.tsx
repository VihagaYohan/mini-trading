import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { touchTarget } from '../../theme/layout';
import { useTheme } from '../../theme/ThemeProvider.native';
import { Text } from '../Text';
import { segmentTone, type SegmentedControlProps } from './SegmentedControl.types';

export function SegmentedControl<Value extends string>({
  accessibilityLabel,
  options,
  value,
  onChange,
  disabled = false,
  variant = 'segmented',
  testID,
}: SegmentedControlProps<Value>) {
  const { theme } = useTheme();
  const { color, radius, space } = theme;
  const tabs = variant === 'tabs';
  return (
    <ScrollView
      horizontal
      testID={testID}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      showsHorizontalScrollIndicator={false}
      style={
        tabs
          ? styles.bare
          : {
              flexGrow: 0,
              borderWidth: 1,
              borderColor: color.borderSubtle,
              borderRadius: radius.md,
              backgroundColor: color.bgSurface,
            }
      }
      contentContainerStyle={tabs ? { gap: space[24] } : styles.content}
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
            // 28 high, as in the design; the slop makes up the 44 px touch target.
            hitSlop={tabs ? (touchTarget - TAB_HEIGHT) / 2 : undefined}
            style={({ pressed }) =>
              tabs
                ? [styles.tab, pressed && styles.pressed]
                : [
                    styles.segment,
                    { paddingHorizontal: space[12], borderRadius: radius.md },
                    pressed && { backgroundColor: color.borderSubtle },
                    selected && { backgroundColor: selectedColor },
                  ]
            }
          >
            <Text
              variant="label"
              weight={tabs ? (selected ? 'bold' : 'medium') : 'semibold'}
              align="center"
              lines={1}
              tone={segmentTone(tabs, selected, disabled)}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const TAB_HEIGHT = 28;

const styles = StyleSheet.create({
  bare: { flexGrow: 0 },
  tab: { minHeight: TAB_HEIGHT, justifyContent: 'center' },
  pressed: { opacity: 0.7 },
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
