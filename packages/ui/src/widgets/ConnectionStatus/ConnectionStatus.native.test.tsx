import { render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { ConnectionStatus } from '.';

it('is announced once when the connection is lost', async () => {
  const announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
    .mockImplementation(() => {});
  const { rerender } = await render(<ConnectionStatus status="connected" message="Offline" />);
  expect(announce).not.toHaveBeenCalled();
  await rerender(<ConnectionStatus status="offline" message="Offline" />);
  expect(screen.getByText('Offline')).toBeOnTheScreen();
  expect(announce).toHaveBeenCalledTimes(1);
});
