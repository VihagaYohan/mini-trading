import { render, screen } from '@testing-library/react-native';
import { PageHeader } from '.';

it('is the page heading, with the brand mark only when asked', async () => {
  await render(<PageHeader title="Good morning" mark testID="header" />);
  expect(screen.getByRole('header', { name: 'Good morning' })).toBeOnTheScreen();
  expect(screen.getByTestId('header-mark')).toBeOnTheScreen();
  await render(<PageHeader title="Investing basics" testID="header" />);
  expect(screen.queryByTestId('header-mark')).toBeNull();
});
