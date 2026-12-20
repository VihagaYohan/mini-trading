import { Skeleton, Stack } from '@sarwa/ui';
import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SCREEN_EDGES } from '@/shell/edges';
import { useScreenPadding } from '@/shell/screen-padding';

/** The scrolling page around a CMS page, with pull to refresh. */
export function Frame({
  children,
  refreshing,
  onRefresh,
  testID,
}: {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  testID?: string;
}) {
  const padding = useScreenPadding();
  return (
    <SafeAreaView style={styles.safeArea} edges={SCREEN_EDGES}>
      <ScrollView
        contentContainerStyle={padding}
        testID={testID}
        refreshControl={
          onRefresh && <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} />
        }
      >
        <Stack gap={24}>{children}</Stack>
      </ScrollView>
    </SafeAreaView>
  );
}

/** The shape of a page while its first copy loads, so nothing jumps when it arrives. */
export function PageSkeleton() {
  return (
    <Frame testID="cms-page-loading">
      <Skeleton width="35%" height={32} />
      <Skeleton shape="block" height={180} />
      <Skeleton shape="block" height={140} />
    </Frame>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
});
