import { Pressable, View } from 'react-native';
import { controlHeight } from '../../theme/layout';
import { navSelected } from '../../theme/nav';
import { useTheme } from '../../theme/ThemeProvider.native';
import { Icon } from '../Icon';
import { Text } from '../Text';
import type { TabBarProps } from './TabBar.types';

/** A tab list, like the system's own tab bars, so screen readers say "tab, 2 of 4, selected". */
export function TabBar<Key extends string>({
  accessibilityLabel,
  items,
  selected,
  onSelect,
  testID,
}: TabBarProps<Key>) {
  const { theme } = useTheme();
  return (
    <View
      testID={testID}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={{
        flexDirection: 'row',
        paddingHorizontal: theme.space[12],
        paddingBottom: theme.space[12],
        paddingTop: theme.space[4],
        borderTopWidth: 1,
        borderTopColor: theme.color.borderSubtle,
        backgroundColor: theme.color.bgSurface,
      }}
    >
      {items.map((item) => {
        const current = item.key === selected;
        return (
          <Pressable
            key={item.key}
            testID={testID && `${testID}-${item.key}`}
            onPress={() => onSelect(item.key)}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: current }}
            style={({ pressed }) => ({
              flex: 1,
              minWidth: 0,
              minHeight: controlHeight.lg,
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.space[4],
              paddingHorizontal: theme.space[4],
              borderRadius: theme.radius.lg,
              backgroundColor: current
                ? theme.color[navSelected.color]
                : pressed
                  ? theme.color.borderSubtle
                  : 'transparent',
            })}
          >
            <Icon name={item.icon} tone={current ? 'brand' : 'muted'} />
            <Text
              variant="caption"
              weight={current ? 'bold' : 'medium'}
              tone={current ? 'brand' : 'muted'}
              align="center"
              lines={1}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
