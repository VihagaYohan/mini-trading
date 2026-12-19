import type { CmsSettings } from '@mini/contracts';
import { ApiError } from '@mini/core/auth';
import { ThemeProvider } from '@sarwa/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SettingsPage } from './SettingsPage';

function setup(settings: () => Promise<CmsSettings>) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const onSignOut = vi.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme="light" language="en">
        <SettingsPage api={{ settings }} onSignOut={onSignOut} />
      </ThemeProvider>
    </QueryClientProvider>,
  );
  return { onSignOut };
}

afterEach(cleanup);

describe('Settings states', () => {
  it('displays empty lists and unconfigured services on legacy API responses', async () => {
    setup(async () => ({
      environment: 'development',
      adminEmails: [],
      allowedExternalDomains: [],
      connectedServices: [{ name: 'Preview builds', status: 'configured', href: null }],
    }));
    expect(await screen.findByText('No admin emails configured')).toBeTruthy();
    expect(screen.getByText('No external domains configured')).toBeTruthy();
    const services = screen.getByRole('region', { name: 'Connected services' });
    expect(within(services).getAllByText('Not configured')).toHaveLength(3);
    expect(within(services).queryByRole('link')).toBeNull();
  });

  it('offers sign out when access to settings is forbidden', async () => {
    const { onSignOut } = setup(async () => {
      throw new ApiError('http', 403, { code: 'forbidden', message: 'Admin access required' });
    });
    expect(await screen.findByText("You don't have access")).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(onSignOut).toHaveBeenCalledOnce();
  });
});
