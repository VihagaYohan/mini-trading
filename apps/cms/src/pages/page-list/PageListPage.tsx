import type { PageContent, PageSummary } from '@mini/contracts';
import { ApiError } from '@mini/core/auth';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Skeleton,
  Stack,
  Text,
} from '@sarwa/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Ellipsis } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { slugInputSchema, type CmsApi } from '@/api/client';
import {
  formatRelativeTime,
  isPagePublished,
  pageUsageLabel,
  pageVersion,
  sortPagesForStudio,
} from './model';

export function PageListPage({
  api,
  onOpen,
  onSignOut,
}: {
  api: CmsApi;
  onOpen: (slug: string) => void;
  onSignOut: () => void;
}) {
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
      void queryClient.invalidateQueries({ queryKey: ['cms-navigation'] });
      void queryClient.invalidateQueries({ queryKey: ['cms-activity'] });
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
    return matchesSearch && matchesStatus;
  });
  const orderedPages = sortPagesForStudio(filtered);
  const systemCount = filtered.filter((page) => page.kind !== 'custom').length;
  const customCount = filtered.filter((page) => page.kind === 'custom').length;

  if (pages.isPending) return <PageLoading />;
  if (pages.error)
    return (
      <PageError error={pages.error} retry={() => void pages.refetch()} onSignOut={onSignOut} />
    );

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
  const published = isPagePublished(page);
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
          published
            ? 'cms-page-status cms-page-status--published'
            : 'cms-page-status cms-page-status--draft'
        }
      >
        <Badge
          label={published ? 'Published' : 'Draft changes'}
          tone={published ? 'success' : 'warning'}
        />
      </span>
      <span role="cell" data-label="Version">
        <Text variant="caption" tone="muted">
          v{pageVersion(page)}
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
  const dialog = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const closeDialog = useRef(onClose);
  closeDialog.current = onClose;

  useEffect(() => {
    if (!open) return;
    previousFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const element = dialog.current;
    const first = element?.querySelector<HTMLElement>('input, select, textarea, button');
    first?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDialog.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const controls = element?.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      );
      if (!controls?.length) return;
      const firstControl = controls[0];
      const lastControl = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === firstControl) {
        event.preventDefault();
        lastControl?.focus();
      } else if (!event.shiftKey && document.activeElement === lastControl) {
        event.preventDefault();
        firstControl?.focus();
      }
    };
    element?.addEventListener('keydown', onKeyDown);
    return () => {
      element?.removeEventListener('keydown', onKeyDown);
      previousFocus.current?.focus();
    };
  }, [open]);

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
        ref={dialog}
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

function PageLoading() {
  return (
    <div className="cms-page-frame cms-pages" role="status" aria-label="Loading pages">
      <Stack gap={16}>
        <Skeleton width="35%" height={32} />
        <Skeleton height={60} />
        <Skeleton height={260} />
      </Stack>
    </div>
  );
}

function PageError({
  error,
  retry,
  onSignOut,
}: {
  error: unknown;
  retry: () => void;
  onSignOut: () => void;
}) {
  const denied = error instanceof ApiError && error.status === 403;
  return (
    <div className="cms-page-frame cms-pages">
      <ErrorState
        layout="page"
        title={denied ? "You don't have access" : 'Could not load pages'}
        body={
          denied
            ? 'Your account is not on the CMS admin allowlist.'
            : error instanceof Error
              ? error.message
              : 'Try again in a moment.'
        }
        action={{ label: 'Retry', onPress: retry }}
        secondaryAction={denied ? { label: 'Sign out', onPress: onSignOut } : undefined}
      />
    </div>
  );
}
