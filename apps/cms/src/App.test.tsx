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

describe('Content Studio Navigation', () => {
  it('searches the route registry, filters compatibility versions, and exposes custom page usage', async () => {
    const user = userEvent.setup();
    const routes = [
      {
        name: 'stock',
        path: '/markets/:symbol',
        source: 'system',
        status: 'published',
        parameters: ['symbol'],
        description: 'Stock details',
        minimumVersion: '1.0.0',
        whereUsed: ['Home · Top movers', 'Stock lists', 'Home · Featured stocks'],
      },
      {
        name: 'page',
        path: '/page/:slug',
        source: 'system',
        status: 'published',
        parameters: ['slug'],
        description: 'Custom CMS page',
        minimumVersion: '1.1.0',
        whereUsed: ['Home · Learn'],
      },
      {
        name: 'basics',
        path: '/page/basics',
        source: 'custom',
        status: 'draft',
        parameters: [],
        description: 'Investing basics',
        minimumVersion: '1.1.0',
        whereUsed: ['Home · Learn'],
      },
      { name: 'watchlist', path: '/watchlist', source: 'system', status: 'published' },
    ];
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (url) =>
        new Response(JSON.stringify(String(url).endsWith('/cms/navigation') ? routes : []), {
          status: 200,
        }),
    );
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Navigation' }));
    const table = await screen.findByRole('table', { name: 'Route registry' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Route', 'Parameters', 'Description', 'Minimum version', 'Where used']);
    expect(within(table).getByText('/markets/:symbol')).toBeTruthy();
    const legacyRow = within(table).getByRole('row', { name: /\/watchlist/ });
    expect(within(legacyRow).getAllByText('Unavailable')).toHaveLength(4);
    await user.click(within(table).getByText('+2 more'));
    expect(within(table).getByText('Home · Featured stocks')).toBeTruthy();
    await user.type(screen.getByRole('searchbox', { name: 'Search routes' }), 'Top movers');
    expect(within(table).queryByText('/page/:slug')).toBeNull();
    await user.clear(screen.getByRole('searchbox', { name: 'Search routes' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Minimum version' }), '1.1.0');
    expect(within(table).queryByText('/markets/:symbol')).toBeNull();
    expect(within(table).getByText('/page/:slug')).toBeTruthy();
    await user.click(screen.getByText('/page/basics'));
    expect(screen.getByText('Where used · Home · Learn')).toBeTruthy();
    expect(screen.getByText('Draft')).toBeTruthy();
  });
});

describe('Content Studio Activity', () => {
  it('shows release history and combines page, author and action filters', async () => {
    const user = userEvent.setup();
    const actorId = '00000000-0000-4000-8000-000000000001';
    const otherId = '00000000-0000-4000-8000-000000000002';
    const events = [
      {
        id: 'home:6',
        type: 'published',
        pageSlug: 'home',
        pageTitle: 'Home',
        actorId,
        actor: 'maya@example.test',
        actorName: 'Maya Ali',
        at: 3,
        summary: 'Updated market summary',
        version: 6,
        releaseNote: 'Updated market summary',
      },
      {
        id: 'stock:4',
        type: 'rolled_back',
        pageSlug: 'stock-detail',
        pageTitle: 'Stock detail',
        actorId: otherId,
        actor: 'omar@example.test',
        actorName: 'Omar Rahim',
        at: 2,
        summary: 'Restored chart position',
        version: 4,
        releaseNote: 'Restored chart position',
      },
      {
        id: 'home:5',
        type: 'published',
        pageSlug: 'home',
        pageTitle: 'Home',
        actorId: otherId,
        actor: 'omar@example.test',
        actorName: 'Omar Rahim',
        at: 1,
        summary: 'Added featured stocks',
        version: 5,
        releaseNote: 'Added featured stocks',
      },
    ];
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (url) =>
        new Response(JSON.stringify(String(url).endsWith('/cms/activity') ? events : []), {
          status: 200,
        }),
    );
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Activity' }));
    const table = await screen.findByRole('table', { name: 'Activity history' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Time', 'Author', 'Action', 'Target', 'Release note']);
    expect(within(table).getByText('Home · v6')).toBeTruthy();
    expect(within(table).getByText('Rolled back')).toBeTruthy();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Page' }), 'home');
    expect(within(table).queryByText('Stock detail · v4')).toBeNull();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Author' }), otherId);
    expect(within(table).getByText('Home · v5')).toBeTruthy();
    expect(within(table).queryByText('Home · v6')).toBeNull();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Action type' }), 'rolled_back');
    expect(screen.getByText('No activity matches')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('0 activity entries');
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Page' }));
    expect(screen.getByText('Stock detail · v4')).toBeTruthy();
  });
});

describe('Content Studio Settings', () => {
  it('shows environment values and opens only configured, safe service destinations', async () => {
    const user = userEvent.setup();
    const settings = {
      environment: 'development',
      adminEmails: ['maya@example.test'],
      allowedExternalDomains: ['example.com', 'help.example.com'],
      connectedServices: [
        { name: 'PostHog', status: 'configured', href: 'https://analytics.example.test/project/1' },
        { name: 'Web preview', status: 'configured', href: 'http://localhost:5174' },
        { name: 'Mobile preview', status: 'configured', href: 'javascript:alert(1)' },
        { name: 'Google OAuth', status: 'configured', href: null },
      ],
    };
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (url) =>
        new Response(JSON.stringify(String(url).endsWith('/cms/settings') ? settings : []), {
          status: 200,
        }),
    );
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    const admins = await screen.findByRole('region', { name: 'Admin allowlist' });
    expect(within(admins).getByText('maya@example.test')).toBeTruthy();
    expect(within(admins).getByText('Read only · Environment configuration')).toBeTruthy();
    expect(
      within(screen.getByRole('region', { name: 'Allowed domains' })).getByText('help.example.com'),
    ).toBeTruthy();
    const services = screen.getByRole('region', { name: 'Connected services' });
    const posthog = within(services).getByRole('link', { name: /PostHog/ });
    expect(posthog.getAttribute('href')).toBe('https://analytics.example.test/project/1');
    expect(posthog.getAttribute('target')).toBe('_blank');
    expect(posthog.getAttribute('rel')).toContain('noopener');
    expect(
      within(services)
        .getByRole('link', { name: /Web preview/ })
        .getAttribute('href'),
    ).toBe('http://localhost:5174');
    expect(within(services).queryByRole('link', { name: /Mobile preview/ })).toBeNull();
    expect(within(services).getByText('Not configured')).toBeTruthy();
    expect(within(services).queryByText('Google OAuth')).toBeNull();
  });
});
