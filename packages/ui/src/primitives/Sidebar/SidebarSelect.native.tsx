import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider.native';
import { Icon } from '../Icon';
import { Text } from '../Text';
import type { SidebarSelectProps } from './SidebarSelect.types';

/** The web sidebar's setting row. Native apps have Settings instead; here a press moves to the next choice. */
export function SidebarSelect<Value extends string>({
  icon,
  accessibilityLabel,
  value,
  options,
  onChange,
  testID,
}: SidebarSelectProps<Value>) {
  const { theme } = useTheme();
  const index = options.findIndex((option) => option.value === value);
  const current = options[index];
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${accessibilityLabel}, ${current?.label ?? ''}`}
      onPress={() => {
        const next = options[(index + 1) % options.length];
        if (next) onChange(next.value);
      }}
      style={{
        minHeight: theme.space[48],
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space[12],
        paddingHorizontal: theme.space[16],
      }}
    >
      <Icon name={icon} tone="secondary" />
      <View style={{ flex: 1 }}>
        <Text variant="label" tone="secondary" lines={1}>
          {current?.label ?? ''}
        </Text>
      </View>
      <Icon name="chevronDown" tone="secondary" size="sm" />
    </Pressable>
  );
}
