import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { TabBar, type NavItem } from '.';

afterEach(cleanup);

const items: NavItem[] = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'markets', label: 'Markets', icon: 'markets', href: '/markets' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
];

it('is a named navigation that marks the open place as the current page', async () => {
  const onSelect = vi.fn();
  render(<TabBar accessibilityLabel="Main" items={items} selected="home" onSelect={onSelect} />);
  const nav = screen.getByRole('navigation', { name: 'Main' });
  expect(within(nav).getAllByRole('listitem')).toHaveLength(3);
  expect(screen.getByRole('button', { name: 'Home' }).getAttribute('aria-current')).toBe('page');
  expect(screen.getByRole('button', { name: 'Home' }).classList).toContain('ui:bg-nav-selected');
  expect(screen.getByRole('button', { name: 'Settings' }).hasAttribute('aria-current')).toBe(false);
  await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
  expect(onSelect).toHaveBeenCalledWith('settings');
});

it('is a link where the place has an address, and opens it in the app', async () => {
  const onSelect = vi.fn();
  render(<TabBar accessibilityLabel="Main" items={items} selected={null} onSelect={onSelect} />);
  const link = screen.getByRole('link', { name: 'Markets' });
  expect(link.getAttribute('href')).toBe('/markets');
  await userEvent.click(link);
  expect(onSelect).toHaveBeenCalledWith('markets');
});

it('can be reached and used with the keyboard', async () => {
  const onSelect = vi.fn();
  render(<TabBar accessibilityLabel="Main" items={items} selected="home" onSelect={onSelect} />);
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Home' }));
  await userEvent.keyboard('{Enter}');
  expect(onSelect).toHaveBeenCalledWith('home');
});

it('keeps its items clear of the home indicator', () => {
  render(
    <TabBar
      accessibilityLabel="Main"
      items={items}
      selected="home"
      onSelect={vi.fn()}
      testID="tabs"
    />,
  );
  expect(screen.getByTestId('tabs').style.paddingBottom).toContain('safe-area-inset-bottom');
});
