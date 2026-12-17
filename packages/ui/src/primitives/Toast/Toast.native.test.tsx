import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { ToastProvider, useToast, type ToastOptions } from '.';

let show: (toast: ToastOptions) => void;
function Page() {
  show = useToast();
  return null;
}

it('shows a message with an action and tells screen readers', async () => {
  const announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
    .mockImplementation(() => {});
  const onPress = jest.fn();
  await render(
    <ToastProvider closeLabel="Close">
      <Page />
    </ToastProvider>,
  );
  await act(() => show({ message: 'Not saved', action: { label: 'Retry', onPress } }));
  expect(screen.getByText('Not saved')).toBeOnTheScreen();
  // The tests run as iOS.
  expect(announce).toHaveBeenCalledWith('Not saved', { queue: true });
  await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('Not saved')).toBeNull();
});
