import { fireEvent, render, screen } from '@testing-library/react-native';
import { IconButton } from '../IconButton/IconButton.native';
import { List, ListItem } from './List.native';

it('shows its items and can be pressed only where asked', async () => {
  const onPress = jest.fn();
  await render(
    <List accessibilityLabel="Settings" testID="list">
      {false}
      <ListItem title="Version" />
      <ListItem title="Language" subtitle="English" onPress={onPress} />
    </List>,
  );
  expect(screen.getByText('Version')).toBeOnTheScreen();
  const lines = screen
    .getByTestId('list')
    .children.map((row) => typeof row !== 'string' && Boolean(row.props.style));
  expect(lines).toEqual([false, true]);
  await fireEvent.press(screen.getByRole('button', { name: /Language/ }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('keeps the action apart from the press and says what is selected', async () => {
  const open = jest.fn();
  const save = jest.fn();
  await render(
    <ListItem
      title="AAPL"
      onPress={open}
      selected
      action={<IconButton icon="star" accessibilityLabel="Save" onPress={save} />}
    />,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(save).toHaveBeenCalledTimes(1);
  expect(open).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'AAPL' })).toBeSelected();
});
