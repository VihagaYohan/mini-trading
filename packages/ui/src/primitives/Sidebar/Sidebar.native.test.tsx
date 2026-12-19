import { darkTheme } from '@sarwa/tokens';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Sidebar } from '.';
import { ThemeProvider } from '../../theme/ThemeProvider.native';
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

it('keeps its mark dark green in dark mode too', async () => {
  await render(
    <ThemeProvider theme="dark" language="en">
      <Sidebar
        accessibilityLabel="Main"
        appName="Mini Trade"
        items={items}
        selected="home"
        onSelect={jest.fn()}
      />
    </ThemeProvider>,
  );
  const json = JSON.stringify(screen.toJSON());
  // Only the name is lime; no surface is.
  expect(json).toContain(`"backgroundColor":"${darkTheme.color.brandSurface}"`);
  expect(json).not.toContain(`"backgroundColor":"${darkTheme.color.brandPrimary}"`);
});
