import { CMS_WIDGETS, pageContentSchema, type CmsPage, type PageContent } from '@mini/contracts';
import { ThemeProvider } from '@sarwa/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CmsApi } from '@/api/client';
import { PageEditorFeature } from './PageEditorFeature';
import { ApiError } from '@mini/core/auth';
import { defaultSection } from './model';

const content: PageContent = {
  schemaVersion: 1,
  slug: 'home',
  kind: 'home',
  title: { en: 'Home', ar: 'الرئيسية' },
  sections: [
    {
      id: 'hero',
      widget: 'heroBanner',
      version: 1,
      props: { title: { en: 'Discover the market', ar: 'اكتشف السوق' } },
      data: null,
      actions: {},
    },
    {
      id: 'movers',
      widget: 'marketMovers',
      version: 1,
      props: { title: { en: 'Top movers', ar: 'الأكثر تحركا' } },
      data: { source: 'topMovers', params: { limit: 3 } },
      actions: {},
    },
  ],
};
const page: CmsPage = {
  summary: {
    id: '00000000-0000-4000-8000-000000000001',
    slug: 'home',
    kind: 'home',
    title: content.title,
    draftUpdatedAt: 1,
    draftVersion: 2,
    publishedVersion: 1,
  },
  draft: content,
  published: { ...content, version: 1, publishedAt: 1 },
  versions: [],
};

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const header = document.createElement('div');
  document.body.append(header);
  const leave = { current: null as ((proceed: () => void) => void) | null };
  const onBack = vi.fn();
  let stored = page;
  const api = {
    getPage: vi.fn(async () => stored),
    listPages: vi.fn(async () => [page.summary]),
    widgets: vi.fn(async () => CMS_WIDGETS),
    settings: vi.fn(async () => ({
      environment: 'test' as const,
      adminEmails: [],
      allowedExternalDomains: ['example.com'],
      connectedServices: [],
    })),
    saveDraft: vi.fn(async (_slug: string, draft: PageContent) => {
      stored = {
        ...stored,
        draft,
        summary: { ...stored.summary, draftVersion: (stored.summary.draftVersion ?? 0) + 1 },
      };
      return stored;
    }),
    publish: vi.fn(async () => {
      stored = {
        ...stored,
        summary: { ...stored.summary, publishedVersion: stored.summary.draftVersion ?? 1 },
      };
      return stored;
    }),
    rollback: vi.fn(),
  } satisfies Partial<CmsApi>;
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={client}>
      <ThemeProvider theme="light" language="en">
        <PageEditorFeature
          slug="home"
          api={api as unknown as CmsApi}
          header={header}
          leaveGuard={leave}
          onBack={onBack}
        />
      </ThemeProvider>
    </QueryClientProvider>,
  );
  return { api, user, leave, header };
}

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
});

describe('CMS page editor', () => {
  it('edits registered data and actions and saves the selected section with its revision', async () => {
    const { api, user } = setup();
    const sections = await screen.findByRole('group', { name: 'Page sections' });
    await user.click(within(sections).getByRole('button', { name: 'Top movers' }));
    await user.click(screen.getByRole('tab', { name: 'Data' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Direction' }), 'losers');
    await user.click(screen.getByRole('tab', { name: 'Actions' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Action' }), 'openStock');
    await user.click(screen.getByRole('button', { name: 'Test action' }));
    expect(screen.getByText('Opens /markets/AAPL in the trading app.')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(api.saveDraft).toHaveBeenCalled());
    expect(api.saveDraft.mock.calls[0]?.[1].sections[1]).toMatchObject({
      data: { source: 'topMovers', params: { direction: 'losers' } },
      actions: { onItemPress: { type: 'openStock', symbol: '$item.symbol' } },
    });
    expect(api.saveDraft).toHaveBeenCalledWith('home', expect.any(Object), {
      draftVersion: 2,
      publishedVersion: 1,
    });
    expect(
      within(sections).getByRole('button', { name: 'Top movers' }).getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('switches the preview language, adds a registered widget, and guards unsaved edits', async () => {
    const { user, leave } = setup();
    await screen.findByText('Discover the market', { selector: 'h3' });
    await user.selectOptions(screen.getByRole('combobox', { name: 'Preview language' }), 'ar');
    expect(screen.getByTestId('editor-device').getAttribute('dir')).toBe('rtl');
    expect(screen.getByText('اكتشف السوق', { selector: 'h3' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Add section' }));
    const library = await screen.findByRole('dialog', { name: 'Add section' });
    await user.type(
      within(library).getByRole('searchbox', { name: 'Search widgets' }),
      'rich text',
    );
    await user.click(within(library).getByRole('button', { name: /Rich text/ }));
    expect(
      within(screen.getByRole('group', { name: 'Page sections' })).getByRole('button', {
        name: 'Rich text',
      }),
    ).toBeTruthy();
    const proceed = vi.fn();
    leave.current?.(proceed);
    const dialog = await screen.findByRole('dialog', { name: 'Unsaved changes' });
    expect(proceed).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Discard' }));
    expect(proceed).toHaveBeenCalledOnce();
  });

  it('keeps local edits and offers a conflict resolution when a save is stale', async () => {
    const { api, user } = setup();
    api.saveDraft.mockRejectedValueOnce(new ApiError('http', 409));
    const input = await screen.findByRole('textbox', { name: 'English' });
    await user.clear(input);
    await user.type(input, 'New headline');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    const dialog = await screen.findByRole('dialog', { name: 'A newer version is available' });
    expect((input as HTMLInputElement).value).toBe('New headline');
    await user.click(within(dialog).getByRole('button', { name: 'Reload latest' }));
    await waitFor(() => expect((input as HTMLInputElement).value).toBe('Discover the market'));
  });

  it('constructs valid sections for every registered widget on both page kinds', () => {
    for (const widget of CMS_WIDGETS)
      for (const kind of ['home', 'stockDetail'] as const) {
        const section = defaultSection(
          widget.name as PageContent['sections'][number]['widget'],
          kind,
        );
        expect(
          pageContentSchema.safeParse({
            ...content,
            kind,
            slug: kind === 'home' ? 'home' : 'stock-detail',
            sections: [section],
          }).success,
          widget.name,
        ).toBe(true);
      }
  });
});
