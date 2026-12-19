import { lightTheme } from '@sarwa/tokens';
import { render, screen } from '@testing-library/react-native';
import { Divider } from '.';
import { Spacer } from '../Spacer';

it('draws a hairline in the subtle border colour, hidden from screen readers', async () => {
  await render(<Divider testID="divider" />);
  expect(screen.getByTestId('divider', { includeHiddenElements: true })).toHaveStyle({
    backgroundColor: lightTheme.color.borderSubtle,
  });
});

it('spaces sections from the space scale', async () => {
  await render(<Spacer size="lg" testID="spacer" />);
  expect(screen.getByTestId('spacer')).toHaveStyle({ padding: 16 });
});
