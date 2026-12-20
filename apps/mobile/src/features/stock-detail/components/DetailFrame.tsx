import { IconButton, Stack } from '@sarwa/ui';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppI18n } from '@/providers/i18n';
import { SCREEN_EDGES } from '@/shell/edges';
import { useScreenPadding } from '@/shell/screen-padding';

/** The scrolling page around the stock, with a back button where there is no split view. */
export function DetailFrame({
  children,
  onBack,
  showBack,
}: {
  children: ReactNode;
  onBack: () => void;
  showBack: boolean;
}) {
  const padding = useScreenPadding();
  const { t } = useAppI18n();
  return (
    <SafeAreaView style={styles.safeArea} edges={SCREEN_EDGES}>
      <ScrollView style={styles.scroll} contentContainerStyle={padding}>
        <Stack gap={16}>
          {showBack && (
            <IconButton icon="back" accessibilityLabel={t('common.back')} onPress={onBack} />
          )}
          {children}
        </Stack>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
});
