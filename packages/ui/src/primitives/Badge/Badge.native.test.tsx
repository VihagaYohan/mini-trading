import { lightTheme } from '@sarwa/tokens';
import { render, screen } from '@testing-library/react-native';
import { Badge } from './Badge.native';

it('says its status in words, on a soft background', async () => {
  await render(<Badge label="Failed" tone="danger" icon="error" testID="badge" />);
  expect(screen.getByText('Failed')).toHaveStyle({ color: lightTheme.color.statusDanger });
  expect(screen.getByTestId('badge')).toHaveStyle({
    backgroundColor: `${lightTheme.color.statusDanger}1a`,
  });
});
