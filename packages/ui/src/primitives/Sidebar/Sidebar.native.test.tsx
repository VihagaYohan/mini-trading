import { fireEvent, render, screen } from '@testing-library/react-native';
import { Sidebar } from '.';
import type { NavItem } from '../TabBar';

const items: NavItem[] = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'markets', label: 'Markets', icon: 'markets' },
];

it('shows the name of the app and selects the open place', async () => {
  const onSelect = jest.fn();
  await render(
    <Sidebar
      accessibilityLabel="Main"
      appName="Mini Trade"
      items={items}
      selected="markets"
      onSelect={onSelect}
      testID="side"
    />,
  );
  expect(screen.getByText('Mini Trade')).toBeOnTheScreen();
  expect(screen.getByTestId('side-brand')).toHaveStyle({ flexDirection: 'column' });
  expect(screen.getByTestId('side')).toHaveStyle({ width: 190 });
  expect(screen.getByRole('tab', { name: 'Markets' })).toBeSelected();
  await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
  expect(onSelect).toHaveBeenCalledWith('home');
});

it('is narrow and without the name as a rail', async () => {
  await render(
    <Sidebar
      accessibilityLabel="Main"
      appName="Mini Trade"
      items={items}
      selected="home"
      onSelect={jest.fn()}
      variant="rail"
      testID="side"
    />,
  );
  expect(screen.queryByText('Mini Trade')).toBeNull();
  expect(screen.getByTestId('side')).toHaveStyle({ width: 104 });
});
