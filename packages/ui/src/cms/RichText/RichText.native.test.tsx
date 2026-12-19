import { fireEvent, render, screen } from '@testing-library/react-native';
import { RichText } from '.';

const blocks = [
  [
    { type: 'text', text: 'Read the ', bold: false },
    { type: 'link', text: 'guide', url: 'https://example.com/g', bold: false },
  ],
] as const;

it('makes links pressable inside the paragraph and hands them to the app', async () => {
  const onLinkPress = jest.fn();
  await render(<RichText blocks={blocks} onLinkPress={onLinkPress} />);
  await fireEvent.press(screen.getByRole('link', { name: 'guide' }));
  expect(onLinkPress).toHaveBeenCalledWith('https://example.com/g');
  expect(screen.getByText(/Read the/)).toBeOnTheScreen();
});
