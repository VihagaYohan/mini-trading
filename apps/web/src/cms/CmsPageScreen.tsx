import { buildPath } from '@mini/contracts';
import { FeatureFlagsContext } from '@mini/core/flags';
import { executePageAction, PageRenderer, type PageActionEvent } from '@mini/core/page';
import { isPageMissing, usePage } from '@mini/core/page-client';
import { ConnectionStatus, EmptyState, ErrorState, Skeleton, Stack, Text } from '@sarwa/ui';
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';

import { useAnalytics } from '@/providers/analytics';
import { useAppI18n } from '@/providers/i18n';
import { usePageClient } from '@/providers/page';
import { useOnline, useRestoringCache } from '@/providers/query';
import { usePageListening } from '@/providers/socket';

import { useSavedStocks, useWidgetRegistry } from './registry';

export interface CmsPageScreenProps {
  slug: string;
  /** Shown when this app cannot read the page at all (a newer schema, a broken publish). */
  fallback?: ReactElement;
}

/**
 * Any CMS page, from the last good copy at once and then fresh from the API. Sections come from
 * the shared registry in core; their views from `@sarwa/ui`. The same screen as on mobile.
 */
export function CmsPageScreen({ slug, fallback }: CmsPageScreenProps) {
  const { locale, t } = useAppI18n();
  const pageClient = usePageClient();
  const flags = useContext(FeatureFlagsContext);
  const analytics = useAnalytics();
  const navigate = useNavigate();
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
        navigate: (route) => navigate(buildPath(route)),
        openStock: (symbol) => navigate(buildPath({ name: 'stock', params: { symbol } })),
        toggleWatchlist: toggleSaved,
        openUrl: (url) => window.open(url, '_blank', 'noopener,noreferrer'),
      });
    },
    [analytics, navigate, slug, toggleSaved],
  );

  const renderer = useMemo(() => new PageRenderer(registry), [registry]);
  const rendered = useMemo(
    () =>
      page.data
        ? renderer.render(
            page.data,
            {
              locale,
              // The web app has no sign-in yet.
              audience: 'guests',
              flags,
              route: slug === 'home' ? { name: 'home' } : { name: 'page', params: { slug } },
            },
            { onAction },
          )
        : null,
    [flags, locale, onAction, page.data, renderer, slug],
  );

  // Once per published version: re-renders report nothing new.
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

  if (restoring || (page.isPending && page.fetchStatus !== 'paused')) return <PageSkeleton />;

  if (!rendered) {
    return (
      <Frame>
        {isPageMissing(page.error) ? (
          <EmptyState
            layout="page"
            icon="noResults"
            title={t('errors.notFoundTitle')}
            body={t('errors.notFoundBody')}
            action={{ label: t('common.backToHome'), onPress: () => navigate('/'), href: '/' }}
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
    <Frame testID={`cms-page-${slug}`}>
      {/* Always mounted: screen readers only notice a change in what is already there. */}
      <ConnectionStatus
        status={offline ? 'offline' : 'connected'}
        message={t('errors.offline')}
        retry={
          online ? { label: t('common.retry'), onPress: () => void page.refetch() } : undefined
        }
        testID="cms-connection"
      />
      <Stack gap={4}>
        <Text variant="titleLg" heading={1}>
          {rendered.page.title[locale]}
        </Text>
        <Text variant="caption" tone="secondary">
          {t('common.disclaimer')}
        </Text>
      </Stack>
      {rendered.sections.map(({ id, view }) => (
        <div key={id}>{view}</div>
      ))}
    </Frame>
  );
}

function Frame({ children, testID }: { children: ReactNode; testID?: string }) {
  return (
    <div className="screen-frame screen-frame--narrow" data-testid={testID}>
      <Stack gap={24}>{children}</Stack>
    </div>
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
