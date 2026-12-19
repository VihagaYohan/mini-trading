import { fireEvent, render, screen } from '@testing-library/react-native';
import { PromoCard } from '.';

it('is one button named by its title and call to action', async () => {
  const onPress = jest.fn();
  await render(
    <PromoCard title="Keep in sync" ctaLabel="Sign in" tone="brand" onPress={onPress} />,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Keep in sync, Sign in' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('has its own button when the card itself does nothing', async () => {
  const onPress = jest.fn();
  await render(<PromoCard title="Simulated" action={{ label: 'Learn more', onPress }} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Learn more' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('reads the body in the name of a pressable card', async () => {
  await render(
    <PromoCard title="New: price alerts" body="Get told" ctaLabel="Try it" onPress={() => {}} />,
  );
  expect(
    screen.getByRole('button', { name: 'New: price alerts, Get told, Try it' }),
  ).toBeOnTheScreen();
});
