import { ApiError, useSession } from '@mini/core/auth';
import {
  ChevronDown,
  CircleHelp,
  Files,
  History,
  Languages,
  Leaf,
  Menu,
  Settings2,
  Waypoints,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  ThemeProvider,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  GoogleSignInButton,
  Icon,
  Skeleton,
  Stack,
  Text,
} from '@sarwa/ui';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { createCmsApi } from '@/api/client';
import { createCmsAuth, loadGoogleIdentity } from '@/auth';
import { cmsConfig } from '@/config';
import { PageEditorPage } from '@/pages/page-editor';
import { PageListPage } from '@/pages/page-list';

const queryClient = new QueryClient();
const auth = createCmsAuth();

type CmsContextValue = { api: ReturnType<typeof createCmsApi> };
const CmsContext = createContext<CmsContextValue | null>(null);

function useCms() {
  const value = useContext(CmsContext);
  if (!value) throw new Error('useCms must be used below CmsContext');
  return value;
}

function AppProviders({ children }: PropsWithChildren) {
  const api = useMemo(() => createCmsApi(auth), []);
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme="light" language="en">
        <CmsContext value={{ api }}>{children}</CmsContext>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export function App() {
  return (
    <AppProviders>
      <AuthGate />
    </AppProviders>
  );
}

function AuthGate() {
  const session = useSession(auth);
  const [problem, setProblem] = useState<string | null>(null);
  const authConfigured = Boolean(cmsConfig.googleClientId || cmsConfig.localAuthEnabled);

  const restore = useCallback(() => {
    setProblem(null);
    void auth.restore().catch((error: unknown) => {
      setProblem(error instanceof Error ? error.message : 'The CMS could not connect to the API.');
    });
  }, []);

  useEffect(() => {
    if (authConfigured) void restore();
  }, [authConfigured, restore]);

  if (!authConfigured) return <SignInPage />;

  if (problem) {
    return (
      <ErrorState
        layout="page"
        title="CMS unavailable"
        body={problem}
        action={{ label: 'Retry', onPress: restore }}
      />
    );
  }
  if (session.status === 'unknown') return <LoadingPage />;
  if (session.status !== 'signed_in') return <SignInPage />;
  return <CmsWorkspace user={session.user} />;
}

function LoadingPage() {
  return (
    <div className="cms-auth-page">
      <Card variant="raised" padding={24}>
        <Stack gap={20} align="center">
          <Skeleton shape="circle" width={52} />
          <Skeleton width={220} />
          <Skeleton width={280} />
        </Stack>
      </Card>
    </div>
  );
}

function SignInPage() {
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function signIn() {
    setProblem(null);
    if (!cmsConfig.googleClientId) {
      setProblem('Set VITE_GOOGLE_CLIENT_ID to enable Google sign-in for this environment.');
      return;
    }
    setLoading(true);
    try {
      await loadGoogleIdentity();
      await new Promise<void>((resolve, reject) => {
        const google = window.google;
        if (!google) return reject(new Error('Google sign-in could not be loaded.'));
        google.accounts.id.initialize({
          client_id: cmsConfig.googleClientId!,
          callback: (response) => {
            if (!response.credential) reject(new Error('Google did not return an ID token.'));
            else void auth.signIn(response.credential).then(resolve).catch(reject);
          },
        });
        google.accounts.id.prompt();
      });
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function signInLocal() {
    setProblem(null);
    setLoading(true);
    try {
      await auth.signInLocal();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Local sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="cms-auth-page">
      <Card variant="raised" padding={24}>
        <Stack gap={24} align="center">
          <div className="cms-brand-mark">
            <Icon name="leaf" size="lg" tone="onBrand" />
          </div>
          <Stack gap={8} align="center">
            <Text variant="titleLg" heading={1} align="center">
              Mini Trade CMS
            </Text>
            <Text tone="secondary" align="center">
              Manage the pages used by the trading clients.
            </Text>
          </Stack>
          {cmsConfig.googleClientId && (
            <GoogleSignInButton
              label="Sign in with Google"
              onPress={() => void signIn()}
              loading={loading}
            />
          )}
          {cmsConfig.localAuthEnabled && (
            <Button
              label="Continue as local admin"
              onPress={() => void signInLocal()}
              loading={loading}
            />
          )}
          {!cmsConfig.googleClientId && !cmsConfig.localAuthEnabled && (
            <Text tone="secondary" align="center">
              Configure Google sign-in or enable the development-only local admin mode.
            </Text>
          )}
          {problem && (
            <div role="alert">
              <Text tone="danger">{problem}</Text>
            </div>
          )}
          <Text variant="caption" tone="muted" align="center">
            Access is restricted to the configured CMS admin allowlist.
          </Text>
        </Stack>
      </Card>
    </div>
  );
}

function CmsWorkspace({
  user,
}: {
  user: { name: string; email: string; pictureUrl: string | null };
}) {
  const { api } = useCms();
  const [screen, setScreen] = useState<
    'pages' | 'translations' | 'navigation' | 'activity' | 'settings'
  >('pages');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [editorHeader, setEditorHeader] = useState<HTMLDivElement | null>(null);
  const leaveEditor = useRef<((proceed: () => void) => void) | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const navigationToggle = useRef<HTMLButtonElement>(null);
  const navigationClose = useRef<HTMLButtonElement>(null);
  const navigationDrawer = useRef<HTMLElement>(null);
  const signOut = () => {
    const proceed = () => void auth.signOut();
    if (leaveEditor.current) leaveEditor.current(proceed);
    else proceed();
  };

  const closeNavigation = useCallback(() => {
    setMobileNavOpen(false);
    if (mobileNavOpen) requestAnimationFrame(() => navigationToggle.current?.focus());
  }, [mobileNavOpen]);

  function navigate(next: typeof screen) {
    const proceed = () => {
      setScreen(next);
      setSelectedSlug(null);
      closeNavigation();
    };
    closeNavigation();
    if (leaveEditor.current) leaveEditor.current(proceed);
    else proceed();
  }

  useEffect(() => {
    if (!mobileNavOpen) return;
    navigationClose.current?.focus();
    const compactViewport = window.matchMedia('(max-width: 1100px)');
    const onViewportChange = (event: MediaQueryListEvent) => {
      if (!event.matches) setMobileNavOpen(false);
    };
    const onDrawerKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeNavigation();
        return;
      }
      if (event.key !== 'Tab') return;
      const controls =
        navigationDrawer.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    compactViewport.addEventListener('change', onViewportChange);
    window.addEventListener('keydown', onDrawerKey);
    return () => {
      compactViewport.removeEventListener('change', onViewportChange);
      window.removeEventListener('keydown', onDrawerKey);
    };
  }, [mobileNavOpen, closeNavigation]);

  useEffect(() => {
    if (!selectedSlug || !editorHeader) return;
    const frame = requestAnimationFrame(() => {
      editorHeader.querySelector<HTMLButtonElement>('.cms-editor-back')?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [editorHeader, selectedSlug]);

  return (
    <>
      <div className={selectedSlug ? 'cms-shell cms-shell--editor' : 'cms-shell'}>
        {mobileNavOpen && (
          <button
            type="button"
            className="cms-drawer-backdrop"
            aria-hidden="true"
            tabIndex={-1}
            onClick={closeNavigation}
          />
        )}
        <aside
          id="cms-navigation"
          ref={navigationDrawer}
          role={mobileNavOpen ? 'dialog' : undefined}
          aria-modal={mobileNavOpen || undefined}
          aria-label={mobileNavOpen ? 'Content Studio navigation' : undefined}
          className={`${mobileNavOpen ? 'cms-sidebar cms-sidebar--open' : 'cms-sidebar'}${selectedSlug ? ' cms-sidebar--editor' : ''}`}
        >
          <div className="cms-sidebar__brand">
            <div className="cms-brand-mark cms-brand-mark--small">
              <Leaf size={28} aria-hidden="true" />
            </div>
            <Text variant="titleMd" weight="semibold" tone="onBrand">
              Mini Trade
            </Text>
            <button
              type="button"
              ref={navigationClose}
              className="cms-drawer-close"
              aria-label="Close navigation drawer"
              onClick={closeNavigation}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <div className="cms-sidebar__eyebrow">
            <Text variant="caption" weight="bold" tone="onBrand">
              CONTENT STUDIO
            </Text>
          </div>
          <nav aria-label="CMS sections" className="cms-nav">
            <NavButton
              active={screen === 'pages'}
              icon={Files}
              label="Pages"
              onPress={() => {
                navigate('pages');
              }}
            />
            <NavButton
              active={screen === 'translations'}
              icon={Languages}
              label="Translations"
              onPress={() => {
                navigate('translations');
              }}
            />
            <NavButton
              active={screen === 'navigation'}
              icon={Waypoints}
              label="Navigation"
              onPress={() => {
                navigate('navigation');
              }}
            />
            <NavButton
              active={screen === 'activity'}
              icon={History}
              label="Activity"
              onPress={() => {
                navigate('activity');
              }}
            />
            <NavButton
              active={screen === 'settings'}
              icon={Settings2}
              label="Settings"
              onPress={() => {
                navigate('settings');
              }}
            />
          </nav>
          <div className="cms-sidebar__footer">
            <div className="cms-sidebar__help">
              <CircleHelp size={20} aria-hidden="true" />
              <span>Help centre</span>
            </div>
          </div>
        </aside>
        <div className="cms-main" inert={mobileNavOpen}>
          <header className="cms-topbar">
            <button
              type="button"
              ref={navigationToggle}
              className="cms-drawer-toggle"
              aria-label="Open navigation"
              aria-expanded={mobileNavOpen}
              aria-controls="cms-navigation"
              onClick={() => setMobileNavOpen((open) => !open)}
            >
              <Menu size={22} aria-hidden="true" />
            </button>
            {selectedSlug ? (
              <div className="cms-editor-topbar" ref={setEditorHeader} />
            ) : (
              <Text variant="titleMd" heading={1}>
                Content Studio
              </Text>
            )}
            <span className="cms-topbar__spacer" />
            <span className="cms-preview-badge">
              <Badge label="Preview" tone="info" />
            </span>
            <details className="cms-user-menu">
              <summary aria-label={`Account menu for ${user.name}`}>
                <span className="cms-avatar" aria-hidden="true">
                  {user.name
                    .split(/\s+/)
                    .filter(Boolean)
                    .map((part) => part[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <div className="cms-user-menu__popover">
                <Text weight="semibold">{user.name}</Text>
                <Text variant="caption" tone="muted">
                  {user.email}
                </Text>
                <Button label="Sign out" variant="ghost" icon="signOut" onPress={signOut} />
              </div>
            </details>
          </header>
          <main className="cms-content">
            {screen === 'pages' &&
              (selectedSlug ? (
                <PageEditorPage
                  key={selectedSlug}
                  slug={selectedSlug}
                  api={api}
                  header={editorHeader}
                  leaveGuard={leaveEditor}
                  onBack={() => navigate('pages')}
                />
              ) : (
                <PageListPage api={api} onOpen={setSelectedSlug} onSignOut={signOut} />
              ))}
            {screen === 'translations' && <TranslationsScreen />}
            {screen === 'navigation' && <NavigationScreen />}
            {screen === 'activity' && <ActivityScreen />}
            {screen === 'settings' && <SettingsScreen />}
          </main>
        </div>
      </div>
    </>
  );
}

function NavButton({
  active,
  icon: Glyph,
  label,
  onPress,
}: {
  active: boolean;
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      className={active ? 'cms-nav__item cms-nav__item--active' : 'cms-nav__item'}
      aria-current={active ? 'page' : undefined}
      aria-label={label}
      onClick={onPress}
    >
      <Glyph size={20} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

function TranslationsScreen() {
  const { api } = useCms();
  const translations = useQuery({ queryKey: ['cms-translations'], queryFn: api.translations });
  const [filter, setFilter] = useState<'all' | 'translated' | 'missing' | 'changed'>('all');
  if (translations.isPending) return <PageLoading />;
  if (translations.error)
    return <CmsError error={translations.error} retry={() => void translations.refetch()} />;
  const entries = translations.data.entries.filter(
    (entry) => filter === 'all' || entry.status === filter,
  );
  return (
    <div className="cms-page-frame">
      <div className="cms-heading">
        <Stack gap={8}>
          <Text variant="titleLg" heading={2}>
            Translations
          </Text>
          <Text tone="secondary">Review English and Arabic content before a page release.</Text>
        </Stack>
        <Badge label={`${entries.length} entries`} tone="neutral" />
      </div>
      <Card padding={0}>
        <div className="cms-toolbar">
          <Text variant="caption" tone="muted">
            Translation catalogue · {translations.data.locale.toUpperCase()}
          </Text>
          <select
            className="cms-select cms-select--compact"
            value={filter}
            onChange={(event) => setFilter(event.target.value as typeof filter)}
          >
            <option value="all">All statuses</option>
            <option value="translated">Translated</option>
            <option value="missing">Missing Arabic</option>
            <option value="changed">Changed</option>
          </select>
        </div>
        {entries.length ? (
          <div className="cms-table cms-table--translations" role="table" aria-label="Translations">
            <div className="cms-table__row cms-table__row--header" role="row">
              <span>Key</span>
              <span>English</span>
              <span>العربية</span>
              <span>Status</span>
            </div>
            {entries.map((entry) => (
              <div className="cms-table__row" role="row" key={entry.key}>
                <span>
                  <Text weight="semibold">{entry.key}</Text>
                  <Text variant="caption" tone="muted">
                    {entry.namespace}
                  </Text>
                </span>
                <Text>{entry.en}</Text>
                <span dir="rtl">
                  <Text>{entry.ar}</Text>
                </span>
                <Badge
                  label={entry.status}
                  tone={entry.status === 'translated' ? 'success' : 'warning'}
                />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon="language"
            title="No translations match"
            body="Try another status filter."
          />
        )}
      </Card>
    </div>
  );
}

function NavigationScreen() {
  const { api } = useCms();
  const navigation = useQuery({ queryKey: ['cms-navigation'], queryFn: api.navigation });
  if (navigation.isPending) return <PageLoading />;
  if (navigation.error)
    return <CmsError error={navigation.error} retry={() => void navigation.refetch()} />;
  return (
    <div className="cms-page-frame">
      <Stack gap={8}>
        <Text variant="titleLg" heading={2}>
          Navigation
        </Text>
        <Text tone="secondary">
          Routes available to widget actions across the web and mobile clients.
        </Text>
      </Stack>
      <Card padding={0}>
        <div className="cms-route-list">
          {navigation.data.map((route) => (
            <div className="cms-route-row" key={`${route.source}:${route.path}`}>
              <Text weight="semibold">{route.name}</Text>
              <Text variant="caption" tone="muted" ltr>
                {route.path}
              </Text>
              <Badge
                label={route.source === 'custom' ? 'Custom page' : 'Shared route'}
                tone={route.source === 'custom' ? 'info' : 'neutral'}
              />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function ActivityScreen() {
  const { api } = useCms();
  const activity = useQuery({ queryKey: ['cms-activity'], queryFn: api.activity });
  if (activity.isPending) return <PageLoading />;
  if (activity.error)
    return <CmsError error={activity.error} retry={() => void activity.refetch()} />;
  return (
    <div className="cms-page-frame">
      <div className="cms-heading">
        <Stack gap={8}>
          <Text variant="titleLg" heading={2}>
            Activity
          </Text>
          <Text tone="secondary">Read-only release and draft history for Content Studio.</Text>
        </Stack>
        <Badge label="Read only" tone="neutral" />
      </div>
      <Card padding={0}>
        {activity.data.length ? (
          activity.data.map((event) => (
            <div className="cms-activity-row" key={event.id}>
              <div className="cms-activity-row__icon">
                <Icon name={event.type === 'published' ? 'check' : 'clock'} size="sm" />
              </div>
              <Stack gap={4}>
                <Text weight="semibold">{event.summary}</Text>
                <Text variant="caption" tone="muted">
                  {event.pageSlug} · {new Date(event.at).toLocaleString()}
                </Text>
              </Stack>
              <Badge
                label={event.type.replace('_', ' ')}
                tone={event.type === 'published' ? 'success' : 'neutral'}
              />
            </div>
          ))
        ) : (
          <EmptyState
            icon="clock"
            title="No activity yet"
            body="Page changes will appear here after the first edit."
          />
        )}
      </Card>
    </div>
  );
}

function SettingsScreen() {
  const { api } = useCms();
  const settings = useQuery({ queryKey: ['cms-settings'], queryFn: api.settings });
  if (settings.isPending) return <PageLoading />;
  if (settings.error)
    return <CmsError error={settings.error} retry={() => void settings.refetch()} />;
  return (
    <div className="cms-page-frame">
      <div className="cms-heading">
        <Stack gap={8}>
          <Text variant="titleLg" heading={2}>
            Settings
          </Text>
          <Text tone="secondary">Read-only environment configuration for this CMS instance.</Text>
        </Stack>
        <Badge label="Read only" tone="neutral" />
      </div>
      <div className="cms-settings-grid">
        <Card padding={24}>
          <Stack gap={16}>
            <Text variant="titleMd" heading={3}>
              Admin allowlist
            </Text>
            {settings.data.adminEmails.map((email) => (
              <Text key={email} ltr>
                {email}
              </Text>
            ))}
          </Stack>
        </Card>
        <Card padding={24}>
          <Stack gap={16}>
            <Text variant="titleMd" heading={3}>
              Allowed domains
            </Text>
            {settings.data.allowedExternalDomains.map((domain) => (
              <Text key={domain} ltr>
                {domain}
              </Text>
            ))}
          </Stack>
        </Card>
        <Card padding={24}>
          <Stack gap={16}>
            <Text variant="titleMd" heading={3}>
              Connected services
            </Text>
            {settings.data.connectedServices.map((service) => (
              <div className="cms-setting-row" key={service.name}>
                <Text>{service.name}</Text>
                <Badge
                  label={service.status.replace('_', ' ')}
                  tone={service.status === 'configured' ? 'success' : 'warning'}
                />
              </div>
            ))}
          </Stack>
        </Card>
      </div>
    </div>
  );
}
function PageLoading() {
  return (
    <div className="cms-page-frame">
      <Stack gap={16}>
        <Skeleton width="35%" height={32} />
        <Skeleton height={60} />
        <Skeleton height={260} />
      </Stack>
    </div>
  );
}
function CmsError({ error, retry }: { error: unknown; retry: () => void }) {
  const denied = error instanceof ApiError && error.status === 403;
  return (
    <div className="cms-page-frame">
      <ErrorState
        layout="page"
        title={denied ? "You don't have access" : 'Could not load CMS data'}
        body={
          denied
            ? 'Your Google account is not on the CMS admin allowlist.'
            : error instanceof Error
              ? error.message
              : 'Try again in a moment.'
        }
        action={{ label: 'Retry', onPress: retry }}
        secondaryAction={
          denied ? { label: 'Sign out', onPress: () => void auth.signOut() } : undefined
        }
      />
    </div>
  );
}
