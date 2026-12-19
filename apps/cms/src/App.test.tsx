import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

vi.mock('@/config', () => ({
  cmsConfig: { apiUrl: 'https://cms-api.example.test', localAuthEnabled: true },
}));

vi.mock('@/auth', () => {
  const session = {
    status: 'signed_in',
    user: { name: 'Local Editor', email: 'editor@example.test', pictureUrl: null },
  };
  return {
    createCmsAuth: () => ({
      getState: () => session,
      subscribe: () => () => undefined,
      restore: async () => session,
      authorized: (request: (token: string) => Promise<Response>) => request('test-token'),
      signOut: async () => undefined,
    }),
    loadGoogleIdentity: vi.fn(),
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Content Studio Pages', () => {
  it('renders accessible page metadata, filters drafts, and keeps navigation available', async () => {
    const user = userEvent.setup();
    const home = {
      id: '00000000-0000-4000-8000-000000000001',
      slug: 'home',
      kind: 'home',
      title: { en: 'Home', ar: 'الرئيسية' },
      draftUpdatedAt: 1,
      draftVersion: 2,
      publishedVersion: 1,
      lastEditedBy: 'Local Editor',
    };
    const about = {
      ...home,
      id: '00000000-0000-4000-8000-000000000002',
      slug: 'about',
      kind: 'custom',
      title: { en: 'About', ar: 'من نحن' },
      draftVersion: 1,
    };
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () => new Response(JSON.stringify([about, home]), { status: 200 }),
    );

    render(<App />);

    const table = await screen.findByRole('table', { name: 'Pages' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Page', 'Slug', 'Status', 'Version', 'Last edited', 'Used in', '']);
    expect(within(table).getAllByRole('row')[1]?.textContent).toContain('Home');
    expect(within(table).getByRole('button', { name: 'Open editor for Home' })).toBeTruthy();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Page status' }), 'draft');
    expect(within(table).getByRole('button', { name: 'Home' })).toBeTruthy();
    expect(within(table).queryByRole('button', { name: 'About' })).toBeNull();
    expect(screen.queryByText('Use a larger screen')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    const drawer = screen.getByRole('dialog', { name: 'Content Studio navigation' });
    expect(within(drawer).getByRole('button', { name: 'Pages' }).getAttribute('aria-current')).toBe(
      'page',
    );
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Content Studio navigation' })).toBeNull();
  });
});
