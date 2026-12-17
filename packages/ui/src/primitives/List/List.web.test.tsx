import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { IconButton } from '../IconButton';
import { List, ListItem } from '.';

afterEach(cleanup);

it('is a list with a name and one entry per item', () => {
  render(
    <List accessibilityLabel="Settings">
      <ListItem title="Language" />
      {false}
      <ListItem title="Alerts" />
    </List>,
  );
  const list = screen.getByRole('list', { name: 'Settings' });
  expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  expect(screen.queryByRole('button')).toBeNull();
});

it('keeps the action apart from the press', async () => {
  const open = vi.fn();
  const save = vi.fn();
  render(
    <ListItem
      title="AAPL"
      subtitle="Apple"
      onPress={open}
      selected
      action={<IconButton icon="star" accessibilityLabel="Save" onPress={save} />}
    />,
  );
  const item = screen.getByRole('button', { name: /AAPL/ });
  expect(item.getAttribute('aria-current')).toBe('true');
  expect(within(item).queryByRole('button')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(save).toHaveBeenCalledOnce();
  expect(open).not.toHaveBeenCalled();
  await userEvent.click(item);
  expect(open).toHaveBeenCalledOnce();
});
