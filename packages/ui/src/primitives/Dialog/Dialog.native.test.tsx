import { fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import { Dialog } from './Dialog.native';

const props = { closeLabel: 'Close', title: 'Discard draft?', testID: 'dialog' };

const windowWidth = (width: number) =>
  jest.spyOn(Dimensions, 'get').mockReturnValue({ width, height: 800, scale: 1, fontScale: 1 });

afterEach(() => jest.restoreAllMocks());

it('shows only while open, with its title as a heading', async () => {
  const { rerender } = await render(<Dialog {...props} open={false} onClose={jest.fn()} />);
  expect(screen.queryByText('Discard draft?')).toBeNull();
  await rerender(<Dialog {...props} open onClose={jest.fn()} />);
  expect(screen.getByRole('header', { name: 'Discard draft?' })).toBeOnTheScreen();
  expect(screen.getByTestId('dialog').props.accessibilityViewIsModal).toBe(true);
});

it('asks to be closed with the button, a press outside and the back button', async () => {
  const onClose = jest.fn();
  await render(<Dialog {...props} open onClose={onClose} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  await fireEvent.press(screen.getByTestId('dialog-outside', { includeHiddenElements: true }));
  expect(onClose).toHaveBeenCalledTimes(2);
  await fireEvent(screen.getByTestId('dialog'), 'requestClose');
  expect(onClose).toHaveBeenCalledTimes(3);
});

it.each([
  ['a sheet at the bottom on a phone', 390, 0],
  ['a centred dialog on a tablet', 820, 16],
])('is %s', async (_, width, bottomRadius) => {
  windowWidth(width);
  await render(<Dialog {...props} open onClose={jest.fn()} />);
  expect(screen.getByTestId('dialog')).toHaveStyle({ borderBottomStartRadius: bottomRadius });
});
