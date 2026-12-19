import { Text } from '@sarwa/ui';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edges } from 'react-native-safe-area-context';

export function EmptyRoute({
  title,
  body,
  edges,
}: {
  title: string;
  body?: string;
  /** Inside the app's shell: `SCREEN_EDGES`, as the shell owns the bottom inset. Default: all. */
  edges?: Edges;
}) {
  return (
    <SafeAreaView style={styles.safeArea} edges={edges}>
      <View style={styles.content}>
        <Text variant="titleMd" heading={1} align="center">
          {title}
        </Text>
        {body && (
          <Text tone="secondary" align="center">
            {body}
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24 },
});
