import { Tabs } from 'expo-router';

import { useAppI18n } from '@/providers/i18n';
import { AdaptiveShell } from '@/shell/AdaptiveShell';

export default function TabsLayout() {
  const { t } = useAppI18n();

  return (
    <AdaptiveShell>
      <Tabs screenOptions={{ headerShown: false, tabBarStyle: { display: 'none' } }}>
        <Tabs.Screen name="index" options={{ title: t('nav.home') }} />
        <Tabs.Screen name="markets" options={{ title: t('nav.markets') }} />
        <Tabs.Screen name="watchlist" options={{ title: t('nav.watchlist') }} />
        <Tabs.Screen name="settings" options={{ title: t('nav.settings') }} />
      </Tabs>
    </AdaptiveShell>
  );
}
