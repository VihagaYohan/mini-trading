import { lightTheme } from '@sarwa/tokens';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { Banner } from '.';

it('is announced on iOS, which the tests run as', async () => {
  const announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
    .mockImplementation(() => {});
  await render(<Banner tone="danger" message="Not loaded" />);
  expect(announce).toHaveBeenCalledWith('Not loaded', { queue: true });
  announce.mockRestore();
});

it('shows its message on a soft background, with an action', async () => {
  const onPress = jest.fn();
  await render(
    <Banner
      tone="warning"
      message="Offline"
      action={{ label: 'Retry', onPress }}
      testID="banner"
    />,
  );
  expect(screen.getByText('Offline')).toBeOnTheScreen();
  expect(screen.getByTestId('banner')).toHaveStyle({
    backgroundColor: `${lightTheme.color.statusWarning}1a`,
  });
  await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});
