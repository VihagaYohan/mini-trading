import { render, screen } from '@testing-library/react-native';
import { Stack } from './Stack.native';

it('takes its gaps from the tokens', async () => {
  await render(<Stack direction="row" gap={12} padding={4} justify="between" testID="stack" />);
  expect(screen.getByTestId('stack')).toHaveStyle({
    flexDirection: 'row',
    gap: 12,
    padding: 4,
    justifyContent: 'space-between',
  });
});

it('can be read aloud when it appears', async () => {
  await render(<Stack role="alert" testID="stack" />);
  expect(screen.getByTestId('stack').props).toMatchObject({
    accessibilityRole: 'alert',
    accessibilityLiveRegion: 'assertive',
  });
});
