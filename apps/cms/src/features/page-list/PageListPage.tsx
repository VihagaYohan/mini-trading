import { Button, Card, EmptyState, Input, Stack, Text } from '@sarwa/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { type CmsApi } from '@/api/client';
import { isPagePublished, sortPagesForStudio } from './model';
import { PageRow } from './components/PageRow';
import { CreatePageDialog } from './components/CreatePageDialog';
import { PageLoading, PageError } from './components/PageStates';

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
