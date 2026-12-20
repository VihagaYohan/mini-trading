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

function languageSelect(onChange = vi.fn()) {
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
            { value: 'en', label: 'English', lang: 'en' },
            { value: 'ar', label: 'العربية', lang: 'ar' },
          ]}
          onChange={onChange}
          testID="language"
        />
      }
    />,
  );
  return { onChange, trigger: screen.getByRole('combobox', { name: 'Language' }) };
}

it('the web sidebar keeps its settings at the bottom, each opening its list next to it', async () => {
  const { onChange, trigger } = languageSelect();
  expect(screen.getByTestId('nav-footer')).toBeTruthy();
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  expect(screen.queryByRole('listbox')).toBeNull();

  await userEvent.click(trigger);
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
  const list = screen.getByRole('listbox', { name: 'Language' });
  // Rendered inside the row's own box, so it is placed against the trigger, never the page.
  expect(trigger.parentElement?.contains(list)).toBe(true);
  expect(screen.getByRole('option', { name: 'English' }).getAttribute('aria-selected')).toBe(
    'true',
  );

  await userEvent.click(screen.getByRole('option', { name: 'العربية' }));
  expect(onChange).toHaveBeenCalledWith('ar');
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(document.activeElement).toBe(trigger);
});

it('the sidebar select works from the keyboard', async () => {
  const { onChange, trigger } = languageSelect();
  trigger.focus();
  await userEvent.keyboard('{ArrowDown}');
  expect(trigger.getAttribute('aria-activedescendant')).toBe(
    screen.getByRole('option', { name: 'English' }).id,
  );
  await userEvent.keyboard('{ArrowDown}');
  expect(trigger.getAttribute('aria-activedescendant')).toBe(
    screen.getByRole('option', { name: 'العربية' }).id,
  );
  await userEvent.keyboard('{Enter}');
  expect(onChange).toHaveBeenCalledWith('ar');

  await userEvent.keyboard('{ArrowDown}');
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(onChange).toHaveBeenCalledTimes(1);
});

it('the sidebar select closes on a press outside without choosing', async () => {
  const { onChange, trigger } = languageSelect();
  await userEvent.click(trigger);
  await userEvent.click(screen.getByText('Mini Trade'));
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(onChange).not.toHaveBeenCalled();
});

it('choosing the current option again does not report a change', async () => {
  const { onChange, trigger } = languageSelect();
  await userEvent.click(trigger);
  await userEvent.click(screen.getByRole('option', { name: 'English' }));
  expect(onChange).not.toHaveBeenCalled();
});
