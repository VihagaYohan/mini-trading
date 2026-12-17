import { Children, isValidElement } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { InsideRow } from '../../internal/InsideRow';
import { useTheme } from '../../theme/ThemeProvider.native';
import { Text } from '../Text';
import type { ListItemProps, ListProps } from './List.types';

export function List({ children, accessibilityLabel, testID }: ListProps) {
  const { theme } = useTheme();
  const line = { borderTopWidth: 1, borderTopColor: theme.color.borderSubtle };
  return (
    <View
      testID={testID}
      accessibilityRole="list"
      accessibilityLabel={accessibilityLabel}
      style={{
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: theme.color.borderSubtle,
        borderRadius: theme.radius.lg,
        backgroundColor: theme.color.bgSurface,
      }}
    >
      {/* toArray leaves out what is not shown, so the first row never gets a line. */}
      {Children.toArray(children).map((child, index) => (
        <View key={isValidElement(child) ? child.key : index} style={index > 0 && line}>
          {child}
        </View>
      ))}
    </View>
  );
}

export function ListItem({
  title,
  subtitle,
  leading,
  meta,
  action,
  onPress,
  selected = false,
  disabled = false,
  testID,
}: ListItemProps) {
  const { theme } = useTheme();
  const row = {
    gap: theme.space[12],
    paddingHorizontal: theme.space[16],
    paddingVertical: theme.space[8],
  };
  const content = (
    <InsideRow value={true}>
      {leading}
      <View style={styles.text}>
        <Text weight="semibold" lines={1} tone={disabled ? 'muted' : 'primary'}>
          {title}
        </Text>
        {subtitle && (
          <Text variant="caption" tone="muted" lines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      {meta}
    </InsideRow>
  );

  return (
    <View
      testID={testID}
      style={[styles.item, selected && { backgroundColor: theme.color.priceFlashUp }]}
    >
      {onPress ? (
        <Pressable
          onPress={onPress}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityState={{ selected, disabled }}
          style={({ pressed }) => [
            styles.row,
            row,
            pressed && { backgroundColor: theme.color.borderSubtle },
          ]}
        >
          {content}
        </Pressable>
      ) : (
        <View style={[styles.row, row]}>{content}</View>
      )}
      {action && (
        <View style={{ paddingEnd: theme.space[8] }}>
          <InsideRow value={true}>{action}</InsideRow>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center' },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  text: { flex: 1, minWidth: 0 },
});
