import { fireEvent, render, screen } from '@testing-library/react-native';
import { Avatar } from './Avatar.native';

it('shows the initials when the image fails', async () => {
  await render(<Avatar name="AAPL" imageUrl="https://x.test/a.png" testID="avatar" />);
  const hidden = { includeHiddenElements: true };
  expect(screen.queryByText('A', hidden)).toBeNull();
  const image = screen.getByTestId('avatar', hidden).children[0]!;
  if (typeof image === 'string') throw new Error('Expected an image');
  await fireEvent(image, 'error');
  expect(screen.getByText('A', hidden)).toBeOnTheScreen();
});
