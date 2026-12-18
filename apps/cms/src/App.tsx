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
  useState,
  type PropsWithChildren,
} from 'react';
import { createCmsApi, slugInputSchema } from '@/api/client';
import { createCmsAuth, loadGoogleIdentity } from '@/auth';
import { cmsConfig } from '@/config';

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
    'pages' | 'translations' | 'routes' | 'activity' | 'settings'
  >('pages');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const signOut = () => void auth.signOut();

  return (
    <div className="cms-shell">
      <aside className={mobileNavOpen ? 'cms-sidebar cms-sidebar--open' : 'cms-sidebar'}>
        <div className="cms-sidebar__brand">
          <div className="cms-brand-mark cms-brand-mark--small">
            <Icon name="leaf" size="md" tone="onBrand" />
          </div>
          <Stack gap={2}>
            <Text variant="label" weight="semibold">
              Mini Trade
            </Text>
            <Text variant="caption" tone="muted">
              Content Studio
            </Text>
          </Stack>
        </div>
        <nav aria-label="CMS sections" className="cms-nav">
          <NavButton
            active={screen === 'pages'}
            icon="home"
            label="Pages"
            onPress={() => {
              setScreen('pages');
              setSelectedSlug(null);
              setMobileNavOpen(false);
            }}
          />
          <NavButton
            active={screen === 'translations'}
            icon="language"
            label="Translations"
            onPress={() => {
              setScreen('translations');
              setSelectedSlug(null);
              setMobileNavOpen(false);
            }}
          />
          <NavButton
            active={screen === 'routes'}
            icon="forward"
            label="Routes reference"
            onPress={() => {
              setScreen('routes');
              setSelectedSlug(null);
              setMobileNavOpen(false);
            }}
          />
          <NavButton
            active={screen === 'activity'}
            icon="clock"
            label="Activity"
            onPress={() => {
              setScreen('activity');
              setSelectedSlug(null);
              setMobileNavOpen(false);
            }}
          />
          <NavButton
            active={screen === 'settings'}
            icon="settings"
            label="Settings"
            onPress={() => {
              setScreen('settings');
              setSelectedSlug(null);
              setMobileNavOpen(false);
            }}
          />
        </nav>
        <div className="cms-sidebar__footer">
          <Text variant="caption" tone="muted">
            Signed in as
          </Text>
          <Text variant="caption" lines={1}>
            {user.email}
          </Text>
          <Button label="Sign out" variant="ghost" icon="signOut" onPress={signOut} />
        </div>
      </aside>
      <div className="cms-main">
        <header className="cms-topbar">
          <Button
            label="Open navigation"
            variant="ghost"
            onPress={() => setMobileNavOpen((open) => !open)}
          />
          <Stack gap={4}>
            <Text variant="titleMd" heading={1}>
              {selectedSlug ? `Edit ${selectedSlug}` : screenLabel(screen)}
            </Text>
            <Text variant="caption" tone="muted">
              Server-driven content workspace
            </Text>
          </Stack>
          <span className="cms-topbar__spacer" />
          <Badge label="Preview" tone="warning" icon="cloud" />
          <div className="cms-avatar" aria-label={user.name}>
            {user.name.slice(0, 1).toUpperCase()}
          </div>
        </header>
        <main className="cms-content">
          {screen === 'pages' &&
            (selectedSlug ? (
              <EditorView slug={selectedSlug} onBack={() => setSelectedSlug(null)} />
            ) : (
              <PagesView onOpen={setSelectedSlug} />
            ))}
          {screen === 'translations' && (
            <PlaceholderScreen
              title="Translations"
              body="Translation releases will use the same draft and publish workflow as pages."
              icon="language"
            />
          )}
          {screen === 'routes' && <RoutesScreen />}
          {screen === 'activity' && (
            <PlaceholderScreen
              title="Activity"
              body="Publishing activity will appear here as the CMS audit log is connected."
              icon="clock"
            />
          )}
          {screen === 'settings' && (
            <PlaceholderScreen
              title="Settings"
              body="Admin allowlists and external URL policies are managed by the API configuration."
              icon="settings"
            />
          )}
        </main>
      </div>
    </div>
  );
}

function NavButton({
  active,
  icon,
  label,
  onPress,
}: {
  active: boolean;
  icon: 'home' | 'language' | 'forward' | 'clock' | 'settings';
  label: string;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      className={active ? 'cms-nav__item cms-nav__item--active' : 'cms-nav__item'}
      onClick={onPress}
    >
      <Icon name={icon} size="sm" />
      <span>{label}</span>
    </button>
  );
}

function screenLabel(screen: string) {
  return screen === 'routes'
    ? 'Routes reference'
    : `${screen.charAt(0).toUpperCase()}${screen.slice(1)}`;
}

function PagesView({ onOpen }: { onOpen: (slug: string) => void }) {
  const { api } = useCms();
  const queryClient = useQueryClient();
  const pages = useQuery({ queryKey: ['cms-pages'], queryFn: api.listPages });
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const create = useMutation({
    mutationFn: api.createPage,
    onSuccess: (page) => {
      void queryClient.invalidateQueries({ queryKey: ['cms-pages'] });
      setCreateOpen(false);
      onOpen(page.summary.slug);
    },
  });
  const filtered = (pages.data ?? []).filter((page) =>
    `${page.title.en} ${page.slug}`.toLowerCase().includes(search.toLowerCase()),
  );

  if (pages.isPending) return <PageLoading />;
  if (pages.error) return <CmsError error={pages.error} retry={() => void pages.refetch()} />;

  return (
    <div className="cms-page-frame">
      <div className="cms-heading">
        <Stack gap={8}>
          <Text variant="titleLg" heading={2}>
            Pages
          </Text>
          <Text tone="secondary">Author and publish the layouts consumed by web and mobile.</Text>
        </Stack>
        <Button label="Create page" icon="plus" onPress={() => setCreateOpen(true)} />
      </div>
      <Card padding={0}>
        <div className="cms-toolbar">
          <Input
            label="Search pages"
            hideLabel
            value={search}
            onChange={setSearch}
            type="search"
            placeholder="Search by name or slug"
            clearLabel="Clear search"
          />
          <Badge label={`${filtered.length} pages`} tone="neutral" />
        </div>
        {filtered.length ? (
          <div className="cms-table" role="table" aria-label="Pages">
            <div className="cms-table__row cms-table__row--header" role="row">
              <span>Page</span>
              <span>Status</span>
              <span>Published</span>
              <span>Action</span>
            </div>
            {filtered.map((page) => (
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
  const status = page.publishedVersion === null ? 'Draft changes' : 'Published';
  return (
    <button
      type="button"
      className="cms-table__row cms-table__row--button"
      onClick={() => onOpen(page.slug)}
    >
      <span>
        <Text weight="semibold">{page.title.en}</Text>
        <Text variant="caption" tone="muted" ltr>
          {page.slug} · {page.kind}
        </Text>
      </span>
      <span>
        <Badge label={status} tone={page.publishedVersion === null ? 'warning' : 'success'} />
      </span>
      <span>
        <Text variant="caption" tone="muted">
          {page.publishedVersion ? `Version ${page.publishedVersion}` : 'Not published'}
        </Text>
      </span>
      <span>
        <Icon name="forward" tone="muted" />
      </span>
    </button>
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
      void queryClient.invalidateQueries({ queryKey: ['cms-pages'] });
    },
    onError: (error) =>
      setSaveState(error instanceof Error ? error.message : 'Draft could not be saved.'),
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
    <Card padding={20}>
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
  return (
    <Card padding={20}>
      <Stack gap={16}>
        <div className="cms-panel-heading">
          <Text variant="titleMd" heading={3}>
            Live preview
          </Text>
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
        </div>
        <div className="cms-device-preview" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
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
          Preview uses shared UI primitives and the page payload that clients will receive.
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
    onChange({ ...section, props: { ...props, [key]: value } } as Section);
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
        <div className="cms-inspector__meta">
          <Text variant="caption" tone="muted">
            Data and actions
          </Text>
          <Text variant="caption">
            {section.data ? 'Registered data source configured' : 'Static content'}
          </Text>
          <Text variant="caption">
            {Object.keys(section.actions).length
              ? `${Object.keys(section.actions).length} action(s) configured`
              : 'No actions configured'}
          </Text>
        </div>
      </Stack>
    </Card>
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

function RoutesScreen() {
  return (
    <div className="cms-page-frame">
      <Stack gap={8}>
        <Text variant="titleLg" heading={2}>
          Routes reference
        </Text>
        <Text tone="secondary">
          These are the routes available to CMS actions. They are shared with both clients.
        </Text>
      </Stack>
      <Card padding={0}>
        <div className="cms-route-list">
          {[
            ['home', '/'],
            ['markets', '/markets'],
            ['stock', '/markets/:symbol'],
            ['watchlist', '/watchlist'],
            ['settings', '/settings'],
            ['page', '/page/:slug'],
            ['alerts', '/alerts'],
          ].map(([name, path]) => (
            <div className="cms-route-row" key={name}>
              <Text weight="semibold">{name}</Text>
              <Text variant="caption" tone="muted" ltr>
                {path}
              </Text>
              <Badge label="Shared route" tone="neutral" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function PlaceholderScreen({
  title,
  body,
  icon,
}: {
  title: string;
  body: string;
  icon: 'language' | 'clock' | 'settings';
}) {
  return (
    <div className="cms-page-frame">
      <EmptyState layout="page" icon={icon} title={title} body={body} />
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
