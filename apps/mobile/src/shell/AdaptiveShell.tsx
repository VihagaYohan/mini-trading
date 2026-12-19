import { adaptiveNavigationOf } from '@mini/core/shell';
import { useSizeClass } from '@mini/core/size';
import { Sidebar, TabBar } from '@sarwa/ui';
import { usePathname, useRouter } from 'expo-router';
import { useMemo, type PropsWithChildren } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppI18n } from '@/providers/i18n';

import { navigationItems, navKeyForPath, ROUTES, type NavKey } from './navigation';

export function AdaptiveShell({ children }: PropsWithChildren) {
  const sizeClass = useSizeClass();
  const { surface } = adaptiveNavigationOf(sizeClass);
  const { t } = useAppI18n();
  const pathname = usePathname();
  const router = useRouter();
  const items = useMemo(() => navigationItems(t), [t]);
  const selected = navKeyForPath(pathname);
  const insets = useSafeAreaInsets();

  const select = (key: NavKey) => {
    if (key !== selected) router.navigate(ROUTES[key]);
  };

  return (
    <View style={{ flex: 1, flexDirection: surface === 'tabs' ? 'column' : 'row' }}>
      {surface !== 'tabs' && (
        <Sidebar
          accessibilityLabel={t('nav.main')}
          appName={t('common.appName')}
          items={items}
          onSelect={select}
          selected={selected}
          testID="adaptive-sidebar"
          variant={surface === 'sidebar' ? 'full' : 'rail'}
        />
      )}
      <View
        testID="adaptive-content"
        style={{ flex: 1, minWidth: 0, paddingBottom: surface === 'tabs' ? 0 : insets.bottom }}
      >
        {children}
      </View>
      {surface === 'tabs' && (
        <TabBar
          accessibilityLabel={t('nav.main')}
          items={items}
          onSelect={select}
          selected={selected}
          bottomInset={insets.bottom}
          testID="adaptive-tabs"
        />
      )}
    </View>
  );
}
