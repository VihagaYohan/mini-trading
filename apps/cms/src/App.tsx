import {
  pageContentSchema,
  type CmsPage,
  type LocalizedText,
  type PageContent,
  type PageSummary,
  type PageVersion,
  type Section,
  type WidgetName,
} from '@mini/contracts';
import { ApiError, useSession } from '@mini/core/auth';
import {
  ChevronDown,
  CircleHelp,
  Ellipsis,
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
  Input,
  Skeleton,
  Stack,
  Text,
} from '@sarwa/ui';
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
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
import { createCmsApi, slugInputSchema } from '@/api/client';
import { createCmsAuth, loadGoogleIdentity } from '@/auth';
import { cmsConfig } from '@/config';
import {
  formatRelativeTime,
  isPagePublished,
  pageUsageLabel,
  pageVersion,
  sortPagesForStudio,
} from '@/pages';

const queryClient = new QueryClient();
const auth = createCmsAuth();

const WIDGETS: readonly { name: WidgetName; description: string }[] = [
  { name: 'heroBanner', description: 'Primary message with optional image and call to action.' },
  { name: 'promoCard', description: 'A compact promotional card with a configurable tone.' },
  { name: 'richText', description: 'Localised markdown content.' },
  { name: 'sectionHeader', description: 'Heading and optional link for a section.' },
  { name: 'divider', description: 'Visual separation between sections.' },
  { name: 'spacer', description: 'Controlled vertical space.' },
  { name: 'stockCarousel', description: 'A list backed by a registered market data source.' },
  { name: 'marketMovers', description: 'Top gaining or losing instruments.' },
  { name: 'watchlistSummary', description: 'The signed-in user’s watchlist.' },
  { name: 'marketSummary', description: 'Broad market summary data.' },
  { name: 'stockHeader', description: 'Header for a stock detail page.' },
  { name: 'keyStats', description: 'Key statistics for a stock.' },
  { name: 'priceChart', description: 'Historical price chart for a stock.' },
];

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
  const [screen, setScreen] = useState<
    'pages' | 'translations' | 'navigation' | 'activity' | 'settings'
  >('pages');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const navigationToggle = useRef<HTMLButtonElement>(null);
  const navigationClose = useRef<HTMLButtonElement>(null);
  const navigationDrawer = useRef<HTMLElement>(null);
  const signOut = () => void auth.signOut();

  const closeNavigation = useCallback(() => {
    setMobileNavOpen(false);
    if (mobileNavOpen) requestAnimationFrame(() => navigationToggle.current?.focus());
  }, [mobileNavOpen]);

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
                setScreen('pages');
                setSelectedSlug(null);
                closeNavigation();
              }}
            />
            <NavButton
              active={screen === 'translations'}
              icon={Languages}
              label="Translations"
              onPress={() => {
                setScreen('translations');
                setSelectedSlug(null);
                closeNavigation();
              }}
            />
            <NavButton
              active={screen === 'navigation'}
              icon={Waypoints}
              label="Navigation"
              onPress={() => {
                setScreen('navigation');
                setSelectedSlug(null);
                closeNavigation();
              }}
            />
            <NavButton
              active={screen === 'activity'}
              icon={History}
              label="Activity"
              onPress={() => {
                setScreen('activity');
                setSelectedSlug(null);
                closeNavigation();
              }}
            />
            <NavButton
              active={screen === 'settings'}
              icon={Settings2}
              label="Settings"
              onPress={() => {
                setScreen('settings');
                setSelectedSlug(null);
                closeNavigation();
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
              <div className="cms-breadcrumb">
                <Button
                  label="Back to pages"
                  variant="ghost"
                  icon="back"
                  onPress={() => setSelectedSlug(null)}
                />
                <Text variant="caption" tone="muted">
                  /
                </Text>
                <Text weight="semibold">{selectedSlug === 'home' ? 'Home' : selectedSlug}</Text>
              </div>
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
                <EditorView slug={selectedSlug} onBack={() => setSelectedSlug(null)} />
              ) : (
                <PagesView onOpen={setSelectedSlug} />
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

function PagesView({ onOpen }: { onOpen: (slug: string) => void }) {
  const { api } = useCms();
  const queryClient = useQueryClient();
  const pages = useQuery({ queryKey: ['cms-pages'], queryFn: api.listPages });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'published' | 'draft'>('all');
  const [app, setApp] = useState<'all' | 'web' | 'mobile'>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const create = useMutation({
    mutationFn: api.createPage,
    onSuccess: (page) => {
      void queryClient.invalidateQueries({ queryKey: ['cms-pages'] });
      setCreateOpen(false);
      onOpen(page.summary.slug);
    },
  });
  const filtered = (pages.data ?? []).filter((page) => {
    const matchesSearch = `${page.title.en} ${page.slug}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesStatus =
      status === 'all' || (status === 'published' ? isPagePublished(page) : !isPagePublished(page));
    // The current page contract is shared by both trading clients.
    return matchesSearch && matchesStatus;
  });
  const orderedPages = sortPagesForStudio(filtered);
  const systemCount = filtered.filter((page) => page.kind !== 'custom').length;
  const customCount = filtered.filter((page) => page.kind === 'custom').length;

  if (pages.isPending) return <PageLoading />;
  if (pages.error) return <CmsError error={pages.error} retry={() => void pages.refetch()} />;

  return (
    <div className="cms-page-frame cms-pages">
      <div className="cms-heading">
        <Stack gap={8}>
          <Text variant="titleLg" heading={2}>
            Pages
          </Text>
          <Text tone="secondary">Manage layouts and content across web and mobile.</Text>
        </Stack>
        <Button label="Create page" onPress={() => setCreateOpen(true)} />
      </div>
      <div className="cms-toolbar cms-pages-toolbar">
        <Input
          label="Search pages"
          hideLabel
          value={search}
          onChange={setSearch}
          type="search"
          placeholder="Search pages"
          clearLabel="Clear search"
        />
        <div className="cms-pages-filters">
          <label className="cms-pages-filter">
            <ChevronDown size={16} aria-hidden="true" />
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as typeof status)}
              aria-label="Page status"
            >
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft changes</option>
            </select>
          </label>
          <label className="cms-pages-filter">
            <ChevronDown size={16} aria-hidden="true" />
            <select
              value={app}
              onChange={(event) => setApp(event.target.value as typeof app)}
              aria-label="Application"
            >
              <option value="all">All apps</option>
              <option value="web">Web</option>
              <option value="mobile">Mobile</option>
            </select>
          </label>
        </div>
      </div>
      <div className="cms-pages-table-card">
        <Card padding={0}>
          {filtered.length ? (
            <div className="cms-table cms-table--pages" role="table" aria-label="Pages">
              <div className="cms-table__row cms-table__row--header" role="row">
                <span role="columnheader">Page</span>
                <span role="columnheader">Slug</span>
                <span role="columnheader">Status</span>
                <span role="columnheader">Version</span>
                <span role="columnheader">Last edited</span>
                <span role="columnheader">Used in</span>
                <span role="columnheader" aria-label="Actions" />
              </div>
              {orderedPages.map((page) => (
                <PageRow key={page.id} page={page} onOpen={onOpen} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon="noResults"
              title="No pages found"
              body="Create a page to link to it from any widget."
              action={{ label: 'Create page', onPress: () => setCreateOpen(true) }}
            />
          )}
        </Card>
      </div>
      <div className="cms-page-summary">
        <Text variant="caption" tone="muted">
          {filtered.length} pages · {systemCount} system pages, {customCount} custom pages
        </Text>
        <Text variant="caption" tone="muted">
          Page 1 of 1
        </Text>
      </div>
      <CreatePageDialog
        open={createOpen}
        loading={create.isPending}
        error={create.error}
        onClose={() => setCreateOpen(false)}
        onCreate={(content) => create.mutate(content)}
      />
    </div>
  );
}

function PageRow({ page, onOpen }: { page: PageSummary; onOpen: (slug: string) => void }) {
  const status = isPagePublished(page) ? 'Published' : 'Draft changes';
  const version = pageVersion(page);
  return (
    <div className="cms-table__row" role="row">
      <span role="cell" className="cms-page-name">
        <button type="button" className="cms-page-link" onClick={() => onOpen(page.slug)}>
          <Text weight="bold">{page.title.en}</Text>
        </button>
      </span>
      <span role="cell" data-label="Slug" className="cms-page-slug">
        <Text variant="caption" tone="muted" ltr>
          {page.slug}
        </Text>
      </span>
      <span
        role="cell"
        data-label="Status"
        className={
          isPagePublished(page)
            ? 'cms-page-status cms-page-status--published'
            : 'cms-page-status cms-page-status--draft'
        }
      >
        <Badge label={status} tone={isPagePublished(page) ? 'success' : 'warning'} />
      </span>
      <span role="cell" data-label="Version">
        <Text variant="caption" tone="muted">
          v{version}
        </Text>
      </span>
      <span role="cell" data-label="Last edited">
        <Text variant="caption" tone="muted">
          {page.lastEditedBy ?? 'Mini Trade'} · {formatRelativeTime(page.draftUpdatedAt)}
        </Text>
      </span>
      <span role="cell" data-label="Used in">
        <Text variant="caption" tone="muted">
          {pageUsageLabel(page.kind)}
        </Text>
      </span>
      <span role="cell" className="cms-page-actions">
        <button
          type="button"
          className="cms-page-action"
          aria-label={`Open editor for ${page.title.en}`}
          onClick={() => onOpen(page.slug)}
        >
          <Ellipsis size={16} aria-hidden="true" />
        </button>
      </span>
    </div>
  );
}

function CreatePageDialog({
  open,
  loading,
  error,
  onClose,
  onCreate,
}: {
  open: boolean;
  loading: boolean;
  error: Error | null;
  onClose: () => void;
  onCreate: (content: PageContent) => void;
}) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugError, setSlugError] = useState<string | undefined>();
  if (!open) return null;
  const submit = () => {
    const result = slugInputSchema.safeParse(slug);
    if (!result.success) {
      setSlugError(result.error.issues[0]?.message);
      return;
    }
    if (!name.trim()) return;
    onCreate({
      schemaVersion: 1,
      slug: result.data,
      kind: 'custom',
      title: { en: name.trim(), ar: name.trim() },
      sections: [],
    });
  };
  return (
    <div className="cms-modal-backdrop" role="presentation">
      <div
        className="cms-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-page-title"
      >
        <Stack gap={20}>
          <Text variant="titleMd" heading={2} id="create-page-title">
            Create page
          </Text>
          <Text tone="secondary">
            A page starts as a validated draft. Add sections in the editor, then publish it to both
            clients.
          </Text>
          <Input
            label="Page name"
            value={name}
            onChange={setName}
            placeholder="e.g. Investing 101"
            required
          />
          <Input
            label="Slug"
            value={slug}
            onChange={(value) => {
              setSlug(value);
              setSlugError(undefined);
            }}
            placeholder="investing-101"
            error={slugError}
            ltr
            required
          />
          <div className="cms-modal__actions">
            <Button label="Cancel" variant="ghost" onPress={onClose} />
            <Button
              label="Create draft"
              onPress={submit}
              loading={loading}
              disabled={!name.trim() || !slug.trim()}
            />
          </div>
          {error && (
            <div role="alert">
              <Text tone="danger">{error.message}</Text>
            </div>
          )}
        </Stack>
      </div>
    </div>
  );
}

function EditorView({ slug, onBack }: { slug: string; onBack: () => void }) {
  const { api } = useCms();
  const queryClient = useQueryClient();
  const pageQuery = useQuery({ queryKey: ['cms-page', slug], queryFn: () => api.getPage(slug) });
  const [draft, setDraft] = useState<PageContent | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [locale, setLocale] = useState<'en' | 'ar'>('en');
  const [saveState, setSaveState] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  useEffect(() => {
    if (pageQuery.data) {
      setDraft(pageQuery.data.draft);
      setSelectedId(pageQuery.data.draft.sections[0]?.id ?? null);
      setSaveState(null);
    }
  }, [pageQuery.data]);
  const save = useMutation({
    mutationFn: (content: PageContent) => api.saveDraft(slug, content),
    onSuccess: (page) => {
      setDraft(page.draft);
      setSaveState('Draft saved');
      setConflict(false);
      void queryClient.invalidateQueries({ queryKey: ['cms-pages'] });
    },
    onError: (error) => {
      const isConflict = error instanceof ApiError && error.status === 409;
      setConflict(isConflict);
      setSaveState(
        isConflict
          ? 'This draft changed in another session.'
          : error instanceof Error
            ? error.message
            : 'Draft could not be saved.',
      );
    },
  });
  const publish = useMutation({
    mutationFn: () => api.publish(slug, 'Published from CMS editor'),
    onSuccess: (page) => {
      setDraft(page.draft);
      setSaveState(`Version ${page.summary.publishedVersion ?? 1} published`);
      void queryClient.invalidateQueries({ queryKey: ['cms-pages'] });
      void queryClient.invalidateQueries({ queryKey: ['cms-versions', slug] });
    },
    onError: (error) => setSaveState(error instanceof Error ? error.message : 'Publish failed.'),
  });
  const isDirty =
    draft && pageQuery.data
      ? JSON.stringify(draft) !== JSON.stringify(pageQuery.data.draft)
      : false;
  if (pageQuery.isPending || !draft) return <PageLoading />;
  if (pageQuery.error)
    return <CmsError error={pageQuery.error} retry={() => void pageQuery.refetch()} />;
  const validation = pageContentSchema.safeParse(draft);
  const selected = draft.sections.find((section) => section.id === selectedId) ?? null;
  const updateDraft = (next: PageContent) => {
    setDraft(next);
    setSaveState('Unsaved changes');
  };
  return (
    <div className="cms-editor">
      <div className="cms-editor__header">
        <Button label="Back to pages" variant="ghost" icon="back" onPress={onBack} />
        <Stack gap={4}>
          <Text variant="titleLg" heading={2}>
            {draft.title.en}
          </Text>
          <Text variant="caption" tone="muted" ltr>
            /{draft.slug}
          </Text>
        </Stack>
        <span className="cms-topbar__spacer" />
        <Badge
          label={isDirty ? 'Unsaved changes' : (saveState ?? 'Draft saved')}
          tone={isDirty ? 'warning' : 'success'}
        />
        <Button
          label="Save draft"
          variant="secondary"
          onPress={() => {
            if (validation.success) save.mutate(draft);
            else setSaveState('Fix validation errors before saving.');
          }}
          loading={save.isPending}
          disabled={!isDirty}
        />
        <Button
          label="Publish"
          onPress={() => {
            if (validation.success) publish.mutate();
            else setSaveState('Fix validation errors before publishing.');
          }}
          loading={publish.isPending}
          disabled={Boolean(isDirty) || !validation.success}
        />
      </div>
      <div className="cms-editor__layout">
        <SectionOutline
          sections={draft.sections}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onChange={(sections) => updateDraft({ ...draft, sections })}
        />
        <PreviewPanel page={draft} locale={locale} onLocaleChange={setLocale} />
        <Inspector
          section={selected}
          locale={locale}
          onChange={(section) =>
            updateDraft({
              ...draft,
              sections: draft.sections.map((item) => (item.id === section.id ? section : item)),
            })
          }
        />
      </div>
      {conflict && (
        <div className="cms-conflict" role="alert">
          <Stack gap={8}>
            <Text weight="semibold" tone="danger">
              Publishing conflict
            </Text>
            <Text variant="caption">
              Reload the latest draft before continuing. Your unsaved local changes will be
              discarded.
            </Text>
          </Stack>
          <Button
            label="Reload draft"
            variant="secondary"
            size="sm"
            onPress={() => {
              setConflict(false);
              setSaveState(null);
              void pageQuery.refetch();
            }}
          />
        </div>
      )}
      {!validation.success && (
        <ValidationBanner
          issues={validation.error.issues.map(
            (issue) => `${issue.path.join('.')} — ${issue.message}`,
          )}
        />
      )}
      <VersionHistory
        slug={slug}
        api={api}
        onRollback={(page) => {
          setDraft(page.draft);
          setSaveState('Rolled back to a new draft.');
          void queryClient.invalidateQueries({ queryKey: ['cms-page', slug] });
        }}
      />
    </div>
  );
}

function SectionOutline({
  sections,
  selectedId,
  onSelect,
  onChange,
}: {
  sections: readonly Section[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onChange: (sections: Section[]) => void;
}) {
  const { api } = useCms();
  const widgetRegistry = useQuery({ queryKey: ['cms-widgets'], queryFn: api.widgets });
  const add = (widget: WidgetName) => {
    const section = defaultSection(widget, `${widget}-${Date.now()}`);
    onChange([...sections, section]);
    onSelect(section.id);
  };
  const move = (index: number, direction: -1 | 1) => {
    const next = [...sections];
    const target = index + direction;
    const current = next[index];
    const targetSection = next[target];
    if (!current || !targetSection) return;
    next[index] = targetSection;
    next[target] = current;
    onChange(next);
  };
  return (
    <Card padding={16}>
      <Stack gap={16}>
        <div className="cms-panel-heading">
          <Text variant="titleMd" heading={3}>
            Sections
          </Text>
          <Badge label={`${sections.length}`} />
        </div>
        <div className="cms-outline">
          {sections.map((section, index) => (
            <div
              key={section.id}
              className={
                section.id === selectedId
                  ? 'cms-outline__item cms-outline__item--selected'
                  : 'cms-outline__item'
              }
            >
              <button type="button" onClick={() => onSelect(section.id)}>
                <span className="cms-outline__icon">
                  <Icon name={widgetIcon(section.widget)} size="sm" />
                </span>
                <span>
                  <Text weight="semibold">{widgetLabel(section.widget)}</Text>
                  <Text variant="caption" tone="muted" ltr>
                    {section.id}
                  </Text>
                </span>
              </button>
              <span className="cms-outline__actions">
                <button
                  type="button"
                  aria-label={`Move ${widgetLabel(section.widget)} up`}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={`Move ${widgetLabel(section.widget)} down`}
                  disabled={index === sections.length - 1}
                  onClick={() => move(index, 1)}
                >
                  ↓
                </button>
              </span>
            </div>
          ))}
        </div>
        <select
          className="cms-select"
          aria-label="Add widget"
          defaultValue=""
          onChange={(event) => {
            if (event.target.value) {
              add(event.target.value as WidgetName);
              event.target.value = '';
            }
          }}
        >
          <option value="" disabled>
            Add section…
          </option>
          {WIDGETS.map((widget) => (
            <option key={widget.name} value={widget.name}>
              {widgetLabel(widget.name)}
            </option>
          ))}
        </select>
        {widgetRegistry.data && (
          <div className="cms-widget-library">
            <Text variant="caption" weight="semibold">
              Widget library
            </Text>
            <Text variant="caption" tone="muted">
              Search the widget registry by name.
            </Text>
            {widgetRegistry.data.slice(0, 5).map((widget) => (
              <button
                type="button"
                className="cms-widget-library__item"
                key={widget.name}
                onClick={() => add(widget.name as WidgetName)}
              >
                <span>
                  <Text weight="semibold">{widgetLabel(widget.name)}</Text>
                  <Text variant="caption" tone="muted">
                    {widget.description}
                  </Text>
                </span>
                <Text variant="caption" tone="muted">
                  v{widget.version}
                </Text>
              </button>
            ))}
          </div>
        )}
        {sections.length === 0 && (
          <Text variant="caption" tone="muted">
            Add a widget to start building this page.
          </Text>
        )}
      </Stack>
    </Card>
  );
}

function PreviewPanel({
  page,
  locale,
  onLocaleChange,
}: {
  page: PageContent;
  locale: 'en' | 'ar';
  onLocaleChange: (locale: 'en' | 'ar') => void;
}) {
  const [device, setDevice] = useState<'phone' | 'tablet' | 'desktop'>('phone');
  return (
    <Card padding={0}>
      <Stack gap={0}>
        <div className="cms-preview-toolbar">
          <div className="cms-preview-devices" role="group" aria-label="Preview device">
            {(['phone', 'tablet', 'desktop'] as const).map((item) => (
              <button
                type="button"
                className={device === item ? 'active' : ''}
                key={item}
                onClick={() => setDevice(item)}
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
          <span className="cms-topbar__spacer" />
          <div className="cms-segmented">
            <button
              type="button"
              className={locale === 'en' ? 'active' : ''}
              onClick={() => onLocaleChange('en')}
            >
              EN
            </button>
            <button
              type="button"
              className={locale === 'ar' ? 'active' : ''}
              onClick={() => onLocaleChange('ar')}
            >
              العربية
            </button>
          </div>
          <Text variant="caption" tone="secondary">
            Signed in
          </Text>
          <span className="cms-preview-toggle" aria-hidden="true" />
        </div>
        <div
          className={`cms-device-preview cms-device-preview--${device}`}
          dir={locale === 'ar' ? 'rtl' : 'ltr'}
        >
          <Text variant="titleMd" heading={4}>
            {page.title[locale]}
          </Text>
          {page.sections.length ? (
            page.sections.map((section) => (
              <PreviewSection key={section.id} section={section} locale={locale} />
            ))
          ) : (
            <div className="cms-preview-empty">
              <Icon name="plus" tone="muted" />
              <Text variant="caption" tone="muted">
                No sections yet
              </Text>
            </div>
          )}
        </div>
        <Text variant="caption" tone="muted">
          {device === 'phone' ? '390 px' : device === 'tablet' ? '768 px' : '1440 px'} · Simulated
          data
        </Text>
      </Stack>
    </Card>
  );
}

function PreviewSection({ section, locale }: { section: Section; locale: 'en' | 'ar' }) {
  const props = section.props as Record<string, unknown>;
  const title = localizedValue(props.title, locale);
  const body = localizedValue(props.body, locale);
  if (section.widget === 'divider') return <hr className="cms-preview-divider" />;
  if (section.widget === 'spacer')
    return <div className={`cms-preview-spacer cms-preview-spacer--${props.size ?? 'md'}`} />;
  return (
    <div className={`cms-preview-widget cms-preview-widget--${section.widget}`}>
      <Badge label={widgetLabel(section.widget)} tone="outline" />
      {title && (
        <Text variant="titleMd" heading={4}>
          {title}
        </Text>
      )}
      {body && <Text tone="secondary">{body}</Text>}
      {section.widget === 'richText' && (
        <Text tone="secondary">
          {localizedValue(props.markdown as { en?: string; ar?: string } | undefined, locale)}
        </Text>
      )}
      {'ctaLabel' in props && localizedValue(props.ctaLabel, locale) && (
        <Button
          label={localizedValue(props.ctaLabel, locale)!}
          size="sm"
          variant="secondary"
          onPress={() => undefined}
        />
      )}
      {!title && !body && section.widget !== 'richText' && (
        <Text tone="muted">
          Configured data source:{' '}
          {section.data && 'source' in section.data ? section.data.source : 'static'}
        </Text>
      )}
    </div>
  );
}

function Inspector({
  section,
  locale,
  onChange,
}: {
  section: Section | null;
  locale: 'en' | 'ar';
  onChange: (section: Section) => void;
}) {
  const [tab, setTab] = useState<'content' | 'data' | 'actions' | 'layout' | 'visibility'>(
    'content',
  );
  if (!section)
    return (
      <Card padding={20}>
        <EmptyState
          layout="page"
          icon="info"
          title="Select a section"
          body="Choose a section from the outline to inspect its content and configuration."
        />
      </Card>
    );
  const props = section.props as Record<string, unknown>;
  const updateProp = (key: string, value: unknown) =>
    key === 'layout' || key === 'visibility'
      ? onChange({ ...section, [key]: value } as Section)
      : onChange({ ...section, props: { ...props, [key]: value } } as Section);
  const editableText = (key: 'title' | 'body' | 'ctaLabel') => {
    const current = props[key] as LocalizedText | undefined;
    if (!current) return null;
    return (
      <div className="cms-inspector__field">
        <Text variant="label" weight="semibold">
          {key === 'ctaLabel' ? 'Call to action' : key.charAt(0).toUpperCase() + key.slice(1)}
        </Text>
        <div className="cms-localized">
          <Input
            label="English"
            value={current.en}
            onChange={(value) => updateProp(key, { ...current, en: value })}
          />
          <Input
            label="العربية"
            value={current.ar}
            onChange={(value) => updateProp(key, { ...current, ar: value })}
            ltr={false}
          />
        </div>
      </div>
    );
  };
  return (
    <Card padding={20}>
      <Stack gap={20}>
        <div className="cms-panel-heading">
          <Stack gap={4}>
            <Text variant="titleMd" heading={3}>
              Inspector
            </Text>
            <Text variant="caption" tone="muted">
              {widgetLabel(section.widget)} · v{section.version}
            </Text>
          </Stack>
          <Badge label={locale === 'ar' ? 'Arabic preview' : 'English preview'} tone="info" />
        </div>
        <div className="cms-inspector-tabs" role="tablist" aria-label="Section settings">
          {(['content', 'data', 'actions', 'layout', 'visibility'] as const).map((item) => (
            <button
              type="button"
              role="tab"
              aria-selected={tab === item}
              className={tab === item ? 'active' : ''}
              key={item}
              onClick={() => setTab(item)}
            >
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </button>
          ))}
        </div>
        {tab === 'content' && (
          <>
            {editableText('title')}
            {editableText('body')}
            {editableText('ctaLabel')}
            {section.widget === 'spacer' && (
              <label className="cms-field-label">
                Size
                <select
                  className="cms-select"
                  value={String(props.size)}
                  onChange={(event) => updateProp('size', event.target.value)}
                >
                  <option value="sm">Small</option>
                  <option value="md">Medium</option>
                  <option value="lg">Large</option>
                </select>
              </label>
            )}
          </>
        )}
        {tab === 'data' && <InspectorData section={section} />}
        {tab === 'actions' && <InspectorActions section={section} />}
        {tab === 'layout' && <InspectorLayout section={section} updateProp={updateProp} />}
        {tab === 'visibility' && <InspectorVisibility section={section} updateProp={updateProp} />}
      </Stack>
    </Card>
  );
}

function InspectorData({ section }: { section: Section }) {
  return (
    <Stack gap={12}>
      <Text variant="label" weight="semibold">
        Data source
      </Text>
      {section.data ? (
        <>
          <Text variant="caption" tone="muted">
            Registered source
          </Text>
          <pre className="cms-code-block">{JSON.stringify(section.data, null, 2)}</pre>
        </>
      ) : (
        <EmptyState
          icon="info"
          title="Static content"
          body="This widget does not request network data."
        />
      )}
    </Stack>
  );
}

function InspectorActions({ section }: { section: Section }) {
  const actions = Object.entries(section.actions);
  return (
    <Stack gap={12}>
      <Text variant="label" weight="semibold">
        Events
      </Text>
      {actions.length ? (
        actions.map(([event, action]) => (
          <div className="cms-inspector-row" key={event}>
            <Text weight="semibold">{event}</Text>
            <Text variant="caption" tone="muted">
              {JSON.stringify(action)}
            </Text>
          </div>
        ))
      ) : (
        <EmptyState
          icon="forward"
          title="No actions configured"
          body="Add an action to make this widget interactive."
        />
      )}
      {actions.length > 0 && (
        <Button label="Test action" variant="secondary" size="sm" onPress={() => undefined} />
      )}
    </Stack>
  );
}

function InspectorLayout({
  section,
  updateProp,
}: {
  section: Section;
  updateProp: (key: string, value: unknown) => void;
}) {
  const layout = section.layout ?? {};
  return (
    <Stack gap={12}>
      <Text variant="label" weight="semibold">
        Responsive layout
      </Text>
      {(['compact', 'medium', 'expanded'] as const).map((size) => {
        const current = layout[size] ?? {};
        return (
          <div className="cms-inspector-layout" key={size}>
            <Text weight="semibold">{size.charAt(0).toUpperCase() + size.slice(1)}</Text>
            <label className="cms-field-label">
              Width
              <select
                className="cms-select"
                value={current.width ?? 'full'}
                onChange={(event) =>
                  updateProp('layout', {
                    ...layout,
                    [size]: { ...current, width: event.target.value },
                  })
                }
              >
                <option value="full">Full</option>
                <option value="half">Half</option>
                <option value="third">Third</option>
              </select>
            </label>
            <label className="cms-field-label">
              Columns
              <select
                className="cms-select"
                value={String(current.columns ?? 1)}
                onChange={(event) =>
                  updateProp('layout', {
                    ...layout,
                    [size]: { ...current, columns: Number(event.target.value) },
                  })
                }
              >
                <option value="1">1 column</option>
                <option value="2">2 columns</option>
                <option value="3">3 columns</option>
              </select>
            </label>
          </div>
        );
      })}
    </Stack>
  );
}

function InspectorVisibility({
  section,
  updateProp,
}: {
  section: Section;
  updateProp: (key: string, value: unknown) => void;
}) {
  const visibility = section.visibility ?? {};
  return (
    <Stack gap={12}>
      <Text variant="label" weight="semibold">
        Visibility
      </Text>
      <label className="cms-field-label">
        Audience
        <select
          className="cms-select"
          value={visibility.audience ?? 'all'}
          onChange={(event) =>
            updateProp('visibility', {
              ...visibility,
              audience: event.target.value === 'all' ? undefined : event.target.value,
            })
          }
        >
          <option value="all">Everyone</option>
          <option value="guests">Guests</option>
          <option value="signedIn">Signed in</option>
        </select>
      </label>
      <label className="cms-field-label">
        Locale
        <select
          className="cms-select"
          value={visibility.locales?.[0] ?? 'all'}
          onChange={(event) =>
            updateProp('visibility', {
              ...visibility,
              locales: event.target.value === 'all' ? undefined : [event.target.value],
            })
          }
        >
          <option value="all">All locales</option>
          <option value="en">English</option>
          <option value="ar">Arabic</option>
        </select>
      </label>
      <Input
        label="Feature flag"
        value={visibility.flag ?? ''}
        onChange={(value) => updateProp('visibility', { ...visibility, flag: value || undefined })}
        placeholder="Optional flag key"
      />
    </Stack>
  );
}

function ValidationBanner({ issues }: { issues: string[] }) {
  return (
    <div className="cms-validation" role="alert">
      <Icon name="warning" tone="danger" />
      <Stack gap={8}>
        <Text weight="semibold" tone="danger">
          Draft needs attention
        </Text>
        {issues.slice(0, 4).map((issue) => (
          <Text variant="caption" tone="danger" key={issue}>
            {issue}
          </Text>
        ))}
      </Stack>
    </div>
  );
}

function VersionHistory({
  slug,
  api,
  onRollback,
}: {
  slug: string;
  api: ReturnType<typeof createCmsApi>;
  onRollback: (page: CmsPage) => void;
}) {
  const versions = useQuery({
    queryKey: ['cms-versions', slug],
    queryFn: () => api.versions(slug),
  });
  const rollback = useMutation({
    mutationFn: (version: number) => api.rollback(slug, version),
    onSuccess: onRollback,
  });
  if (!versions.data?.length) return null;
  return (
    <div className="cms-history">
      <div className="cms-panel-heading">
        <Text variant="titleMd" heading={3}>
          Version history
        </Text>
        <Badge label={`${versions.data.length} releases`} />
      </div>
      <div className="cms-history__list">
        {versions.data.map((version) => (
          <VersionRow
            key={version.version}
            version={version}
            onRollback={() => rollback.mutate(version.version)}
            loading={rollback.isPending}
          />
        ))}
      </div>
    </div>
  );
}

function VersionRow({
  version,
  onRollback,
  loading,
}: {
  version: PageVersion;
  onRollback: () => void;
  loading: boolean;
}) {
  return (
    <div className="cms-history__row">
      <Stack gap={4}>
        <Text weight="semibold">Version {version.version}</Text>
        <Text variant="caption" tone="muted">
          {new Date(version.publishedAt).toLocaleString()} · {version.note ?? 'No note'}
        </Text>
      </Stack>
      <Button
        label="Use as draft"
        variant="ghost"
        size="sm"
        onPress={onRollback}
        loading={loading}
      />
    </div>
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

function defaultSection(widget: WidgetName, id: string): Section {
  const title = { en: widgetLabel(widget), ar: widgetLabel(widget) };
  switch (widget) {
    case 'heroBanner':
      return { id, widget, version: 1, props: { title }, data: null, actions: {} };
    case 'promoCard':
      return { id, widget, version: 1, props: { title, tone: 'neutral' }, data: null, actions: {} };
    case 'richText':
      return {
        id,
        widget,
        version: 1,
        props: { markdown: { en: 'Add content here.', ar: 'أضف المحتوى هنا.' } },
        data: null,
        actions: {},
      };
    case 'sectionHeader':
      return { id, widget, version: 1, props: { title }, data: null, actions: {} };
    case 'divider':
      return { id, widget, version: 1, props: {}, data: null, actions: {} };
    case 'spacer':
      return { id, widget, version: 1, props: { size: 'md' }, data: null, actions: {} };
    case 'stockCarousel':
      return {
        id,
        widget,
        version: 1,
        props: { title },
        data: { source: 'topMovers', params: { limit: 5, direction: 'gainers' } },
        actions: {},
      };
    case 'marketMovers':
      return {
        id,
        widget,
        version: 1,
        props: { title },
        data: { source: 'topMovers', params: { limit: 5 } },
        actions: {},
      };
    case 'watchlistSummary':
      return {
        id,
        widget,
        version: 1,
        props: { title },
        data: { source: 'watchlist', params: { limit: 5 } },
        actions: {},
      };
    case 'marketSummary':
      return {
        id,
        widget,
        version: 1,
        props: { title },
        data: { source: 'marketSummary', params: {} },
        actions: {},
      };
    case 'stockHeader':
      return {
        id,
        widget,
        version: 1,
        props: {},
        data: { source: 'stockQuote', params: { symbol: '$route.symbol' } },
        actions: {},
      };
    case 'keyStats':
      return {
        id,
        widget,
        version: 1,
        props: { title },
        data: { source: 'stockQuote', params: { symbol: '$route.symbol' } },
        actions: {},
      };
    case 'priceChart':
      return {
        id,
        widget,
        version: 1,
        props: {},
        data: { source: 'stockHistory', params: { symbol: '$route.symbol', range: '1D' } },
        actions: {},
      };
  }
  throw new Error(`Unsupported widget: ${widget}`);
}

function widgetLabel(widget: string) {
  return widget.replace(/([A-Z])/g, ' $1').replace(/^./, (char) => char.toUpperCase());
}
function widgetIcon(widget: WidgetName): 'home' | 'chart' | 'language' | 'info' | 'markets' {
  return widget === 'richText'
    ? 'language'
    : widget === 'priceChart'
      ? 'chart'
      : widget === 'divider' || widget === 'spacer'
        ? 'info'
        : widget.includes('stock') || widget.includes('market')
          ? 'markets'
          : 'home';
}
function localizedValue(value: unknown, locale: 'en' | 'ar') {
  return typeof value === 'object' && value !== null && locale in value
    ? String((value as Record<string, unknown>)[locale])
    : undefined;
}
