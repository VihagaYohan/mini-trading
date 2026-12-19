import { fireEvent, render, screen } from '@testing-library/react-native';
import { lightTheme } from '@sarwa/tokens';
import { TabBar, type NavItem } from '.';

const items: NavItem[] = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'markets', label: 'Markets', icon: 'markets' },
];

it('is a tab list with the open place selected', async () => {
  const onSelect = jest.fn();
  await render(
    <TabBar accessibilityLabel="Main" items={items} selected="markets" onSelect={onSelect} />,
  );
  expect(screen.getByLabelText('Main')).toHaveProp('accessibilityRole', 'tablist');
  expect(screen.getByRole('tab', { name: 'Markets' })).toBeSelected();
  expect(screen.getByRole('tab', { name: 'Markets' })).toHaveStyle({
    backgroundColor: lightTheme.color.navSelected,
  });
  expect(screen.getByRole('tab', { name: 'Home' })).not.toBeSelected();
  await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
  expect(onSelect).toHaveBeenCalledWith('home');
});

it('keeps its items clear of the home indicator', async () => {
  await render(
    <TabBar
      accessibilityLabel="Main"
      items={items}
      selected="home"
      onSelect={jest.fn()}
      bottomInset={34}
      testID="tabs"
    />,
  );
  expect(screen.getByTestId('tabs')).toHaveStyle({
    paddingBottom: lightTheme.space[12] + 34,
  });
});
