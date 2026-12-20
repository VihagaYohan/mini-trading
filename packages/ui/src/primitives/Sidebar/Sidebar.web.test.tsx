import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { Sidebar, SidebarSelect } from '.';
import type { NavItem } from '../TabBar';

afterEach(cleanup);

const items: NavItem[] = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'markets', label: 'Markets', icon: 'markets' },
];

it('shows the name of the app and marks the open place', async () => {
  const onSelect = vi.fn();
  render(
    <Sidebar
      accessibilityLabel="Main"
      appName="Mini Trade"
      items={items}
      selected="markets"
      onSelect={onSelect}
      testID="side"
    />,
  );
  expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy();
  expect(screen.getByText('Mini Trade')).toBeTruthy();
  expect(screen.getByTestId('side-brand').classList).toContain('ui:flex-col');
  expect(screen.getByRole('button', { name: 'Markets' }).getAttribute('aria-current')).toBe('page');
  expect(screen.getByTestId('side').style.width).toBe('190px');
  await userEvent.click(screen.getByRole('button', { name: 'Home' }));
  expect(onSelect).toHaveBeenCalledWith('home');
});

it('is narrow and without the name as a rail', () => {
  render(
    <Sidebar
      accessibilityLabel="Main"
      appName="Mini Trade"
      items={items}
      selected="home"
      onSelect={vi.fn()}
      variant="rail"
      testID="side"
    />,
  );
  expect(screen.queryByText('Mini Trade')).toBeNull();
  expect(screen.getByTestId('side').style.width).toBe('104px');
  expect(screen.getByRole('button', { name: 'Home' })).toBeTruthy();
});

it('the web sidebar keeps its settings at the bottom, each a native select', async () => {
  const onChange = vi.fn();
  render(
    <Sidebar
      accessibilityLabel="Main"
      appName="Mini Trade"
      items={items}
      selected="home"
      onSelect={() => {}}
      variant="web"
      testID="nav"
      footer={
        <SidebarSelect
          icon="language"
          accessibilityLabel="Language"
          value="en"
          options={[
            { value: 'en', label: 'English' },
            { value: 'ar', label: 'العربية', lang: 'ar' },
          ]}
          onChange={onChange}
        />
      }
    />,
  );
  expect(screen.getByTestId('nav-footer')).toBeTruthy();
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'ar');
  expect(onChange).toHaveBeenCalledWith('ar');
});
