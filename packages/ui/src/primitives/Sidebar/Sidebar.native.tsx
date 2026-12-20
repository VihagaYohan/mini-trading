import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider.native';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { MARK, sidebarWidth, type SidebarProps } from './Sidebar.types';

/** A tab list on the start edge, like the tab bar, so screen readers say which place is open. */
export function Sidebar<Key extends string>({
  accessibilityLabel,
  items,
  selected,
  onSelect,
  variant: requested = 'full',
  appName,
  testID,
}: SidebarProps<Key>) {
  const { theme } = useTheme();
  const variant = requested === 'web' ? 'full' : requested;
  const full = variant === 'full';
  return (
    <View
      testID={testID}
      style={{
        width: sidebarWidth[variant],
        height: '100%',
        flexShrink: 0,
        gap: theme.space[12],
        paddingTop: theme.space[32],
        paddingHorizontal: theme.space[8],
        borderEndWidth: 1,
        borderEndColor: theme.color.borderSubtle,
        backgroundColor: theme.color.bgSurface,
      }}
    >
      <View
        testID={testID && `${testID}-brand`}
        style={{
          flexDirection: 'column',
          alignItems: full ? 'flex-start' : 'center',
          gap: full ? 0 : theme.space[12],
          paddingHorizontal: full ? theme.space[4] : 0,
        }}
      >
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            width: MARK,
            height: MARK,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: theme.radius.lg,
            backgroundColor: theme.color.brandSurface,
          }}
        >
          <Icon name="leaf" tone="onBrandSurface" />
        </View>
        {full && (
          <Text variant="titleMd" tone="brand">
            {appName}
          </Text>
        )}
      </View>
      <View
        accessibilityRole="tablist"
        accessibilityLabel={accessibilityLabel}
        style={{ gap: theme.space[4] }}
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
                minHeight: theme.space[64],
                flexDirection: full ? 'row' : 'column',
                alignItems: 'center',
                justifyContent: full ? 'flex-start' : 'center',
                gap: theme.space[full ? 12 : 4],
                paddingHorizontal: theme.space[full ? 12 : 4],
                borderRadius: theme.radius.lg,
                backgroundColor: current
                  ? theme.color.navSelected
                  : pressed
                    ? theme.color.borderSubtle
                    : 'transparent',
              })}
            >
              <Icon name={item.icon} tone={current ? 'brand' : 'muted'} />
              <Text
                variant={full ? 'bodyMd' : 'caption'}
                weight={current ? 'bold' : 'medium'}
                tone={current ? 'brand' : 'muted'}
                align={full ? 'start' : 'center'}
                lines={1}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
