import { fireEvent, render, screen } from '@testing-library/react-native';
import { HeroBanner } from '.';

it('has a heading and one action', async () => {
  const onPress = jest.fn();
  await render(<HeroBanner title="Investing basics" action={{ label: 'Browse', onPress }} />);
  expect(screen.getByRole('header', { name: 'Investing basics' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Browse' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('drops an image that fails to load instead of leaving a hole', async () => {
  await render(
    <HeroBanner title="Basics" image={{ url: 'https://example.com/a.png', alt: 'A chart' }} />,
  );
  const image = screen.getByRole('image', { name: 'A chart' });
  await fireEvent(image, 'error');
  expect(screen.queryByRole('image', { name: 'A chart' })).toBeNull();
});
