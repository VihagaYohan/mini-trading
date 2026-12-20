import { buildPath } from '@mini/contracts';
import { FeatureFlagsContext } from '@mini/core/flags';
import { executePageAction, PageRenderer, type PageActionEvent } from '@mini/core/page';
import { isPageMissing, usePage } from '@mini/core/page-client';
import { greetingKeyFor } from '@mini/core/i18n';
import {
  ConnectionStatus,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
  Stack,
  Text,
} from '@sarwa/ui';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { Linking, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAnalytics } from '@/providers/analytics';
import { useAppI18n } from '@/providers/i18n';
import { usePageClient } from '@/providers/page';
import { useOnline, useRestoringCache } from '@/providers/query';
import { useSession } from '@/providers/session';
import { usePageListening } from '@/providers/socket';
import { SCREEN_EDGES } from '@/shell/edges';
import { useScreenPadding } from '@/shell/screen-padding';

import { useSavedStocks, useWidgetRegistry } from './registry';

export interface CmsPageScreenProps {
  slug: string;
  /** Shown when this app cannot read the page at all (a newer schema, a broken publish). */
  fallback?: ReactElement;
}

/**
 * Any CMS page, from the last good copy at once and then fresh from the API. The app owns no
 * widget here: sections come from the registry, and their views from `@sarwa/ui`.
 */
export function CmsPageScreen({ slug, fallback }: CmsPageScreenProps) {
  const { locale, t } = useAppI18n();
  const pageClient = usePageClient();
  const queryClient = useQueryClient();
  const flags = useContext(FeatureFlagsContext);
  const analytics = useAnalytics();
  const session = useSession();
  const online = useOnline();
  const restoring = useRestoringCache();
  const registry = useWidgetRegistry();
  const { toggle: toggleSaved } = useSavedStocks();
  const page = usePage(pageClient, slug);
  usePageListening();

  const onAction = useCallback(
    ({ action, event, sectionId }: PageActionEvent) => {
      analytics.track('cms_action_triggered', { slug, event, sectionId, action: action.type });
      executePageAction(action, {
        navigate: (route) => router.push(buildPath(route) as never),
        openStock: (symbol) =>
          router.push(buildPath({ name: 'stock', params: { symbol } }) as never),
        toggleWatchlist: toggleSaved,
        openUrl: (url) => void Linking.openURL(url),
      });
    },
    [analytics, slug, toggleSaved],
  );

  const renderer = useMemo(() => new PageRenderer(registry), [registry]);
  const rendered = useMemo(
    () =>
      page.data
        ? renderer.render(
            page.data,
            {
              locale,
              audience: session.status === 'signed_in' ? 'signedIn' : 'guests',
              flags,
              route: slug === 'home' ? { name: 'home' } : { name: 'page', params: { slug } },
            },
            { onAction },
          )
        : null,
    [flags, locale, onAction, page.data, renderer, session.status, slug],
  );

  // Skipped sections are left out without a trace on screen (an unknown widget would only
  // confuse), but the editors hear of them.
  // Once per published version: re-renders (a refetch, pull to refresh) report nothing new.
  const skipped =
    rendered?.status === 'ok'
      ? rendered.skippedSections.filter((section) => section.reason !== 'notVisible')
      : [];
  const skippedKey = `${page.data?.version}:${skipped.map((section) => section.id).join(',')}`;
  const reported = useRef<string>(undefined);
  const latestSkipped = useRef(skipped);
  latestSkipped.current = skipped;
  useEffect(() => {
    if (!latestSkipped.current.length || reported.current === skippedKey) return;
    reported.current = skippedKey;
    for (const section of latestSkipped.current) {
      analytics.track('cms_section_skipped', { slug, ...section });
    }
  }, [analytics, skippedKey, slug]);

  // Pull to refresh: the page and every query its sections show.
  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    // Only what a CMS page shows: other tabs keep their own refresh.
    await queryClient
      .refetchQueries({
        type: 'active',
        predicate: ({ queryKey }) =>
          (queryKey[0] === 'page' && queryKey[1] === slug) ||
          queryKey[0] === 'market' ||
          queryKey[0] === 'watchlist',
      })
      .finally(() => setRefreshing(false));
  }, [queryClient, slug]);

  if (restoring || (page.isPending && page.fetchStatus !== 'paused')) return <PageSkeleton />;

  if (!rendered) {
    // Nothing saved and nothing fetched: offline on a first launch, or the page is not there.
    const missing = isPageMissing(page.error);
    return (
      <Frame>
        {missing ? (
          <EmptyState
            layout="page"
            icon="noResults"
            title={t('errors.notFoundTitle')}
            body={t('errors.notFoundBody')}
            action={{ label: t('common.backToHome'), onPress: () => router.replace('/') }}
          />
        ) : (
          <ErrorState
            layout="page"
            title={online ? t('errors.generic') : t('errors.offline')}
            body={t('errors.checkConnection')}
            action={{
              label: t('common.retry'),
              onPress: () => void page.refetch(),
              loading: page.isFetching,
            }}
          />
        )}
      </Frame>
    );
  }
  if (rendered.status !== 'ok') {
    return (
      fallback ?? (
        <Frame>
          <EmptyState
            layout="page"
            icon="info"
            title={t('errors.generic')}
            body={t('errors.checkConnection')}
          />
        </Frame>
      )
    );
  }

  const offline = !online || page.isFallback;
  return (
    <Frame refreshing={refreshing} onRefresh={refresh} testID={`cms-page-${slug}`}>
      {/* Always mounted: screen readers only notice a change in what is already there. */}
      <ConnectionStatus
        status={offline ? 'offline' : 'connected'}
        message={t('errors.offline')}
        retry={
          online ? { label: t('common.retry'), onPress: () => void page.refetch() } : undefined
        }
        testID="cms-connection"
      />
      {/* As on `Home · 390`: Home greets by the time of day, with the brand mark; other pages
          show their own title. The disclaimer closes the page. */}
      <PageHeader
        title={
          rendered.page.kind === 'home'
            ? t(greetingKeyFor(new Date().getHours()))
            : rendered.page.title[locale]
        }
        mark={rendered.page.kind === 'home'}
        testID="cms-page-header"
      />
      {rendered.sections.map(({ id, view }) => (
        <View key={id}>{view}</View>
      ))}
      <Text variant="caption" tone="muted">
        {t('common.disclaimer')}
      </Text>
    </Frame>
  );
}

function Frame({
  children,
  refreshing,
  onRefresh,
  testID,
}: {
  children: React.ReactNode;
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
function PageSkeleton() {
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
