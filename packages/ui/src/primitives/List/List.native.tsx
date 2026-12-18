import { Children, isValidElement } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { alpha, SELECTED } from '../../internal/alpha';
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
  size = 'md',
  accessibilityLabel,
  disabled = false,
  busy = false,
  testID,
}: ListItemProps) {
  const { theme } = useTheme();
  const row = {
    minHeight: size === 'lg' ? 80 : 56,
    // As in the design: rows of stocks are tighter.
    gap: theme.space[size === 'lg' ? 8 : 12],
    paddingStart: theme.space[size === 'lg' ? 12 : 16],
    paddingEnd: theme.space[size === 'md' ? 16 : action ? 4 : 12],
    paddingVertical: theme.space[8],
  };
  const content = (
    <InsideRow value={true}>
      {leading}
      {/* Room for a symbol, whatever else is in the row. */}
      <View style={[styles.text, size === 'lg' && { minWidth: theme.space[64] }]}>
        <Text
          weight={size === 'lg' ? 'bold' : 'semibold'}
          lines={1}
          tone={disabled ? 'muted' : 'primary'}
        >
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
      style={[
        styles.item,
        selected && { backgroundColor: alpha(theme.color.priceFlashUp, SELECTED) },
      ]}
    >
      {onPress ? (
        <Pressable
          // Not `disabled` while busy: it would be read as dimmed.
          onPress={busy ? undefined : onPress}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityState={{ selected, disabled, busy }}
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
        <View style={{ paddingEnd: theme.space[size === 'lg' ? 12 : 8] }}>
          <InsideRow value={true}>{action}</InsideRow>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center' },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
});
