import { useEffect } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import { touchTarget } from '../../theme/layout';
import { useTheme } from '../../theme/ThemeProvider.native';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { toastIcons, type ToastHostProps } from './Toast.types';

export function ToastHost({ toast, onClose, closeLabel, bottomOffset = 0 }: ToastHostProps) {
  const { theme } = useTheme();
  const { color, radius, space } = theme;

  useEffect(() => {
    // iOS has no live regions.
    if (toast && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(toast.message);
  }, [toast]);

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.host, { padding: space[16], bottom: bottomOffset }]}
    >
      {toast && (
        <View
          style={[
            styles.toast,
            {
              gap: space[8],
              paddingStart: space[16],
              paddingEnd: space[4],
              borderRadius: radius.md,
              backgroundColor: color.brandPrimary,
            },
          ]}
        >
          <Icon name={toastIcons[toast.tone ?? 'success']} tone="onBrand" />
          <View style={[styles.message, { paddingVertical: space[8] }]}>
            <Text variant="label" tone="onBrand">
              {toast.message}
            </Text>
          </View>
          {toast.action && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onClose();
                toast.action?.onPress();
              }}
              style={[styles.button, { paddingHorizontal: space[8] }]}
            >
              <Text variant="label" weight="semibold" tone="onBrand">
                {toast.action.label}
              </Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={closeLabel}
            onPress={onClose}
            style={styles.button}
          >
            <Icon name="close" tone="onBrand" />
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Lets presses through to the screen behind it.
  host: {
    position: 'absolute',
    start: 0,
    end: 0,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: 462,
    minHeight: 56,
  },
  message: { flex: 1 },
  button: {
    minWidth: touchTarget,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
