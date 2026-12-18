import { fireEvent, render, screen } from '@testing-library/react-native';
import { MarketSummaryCard } from '.';

const props = {
  title: 'Market overview',
  subtitle: 'Mini 500 · Simulated index',
  valueText: '5,842.47',
  direction: 'up' as const,
  changeText: '+46.95 (+0.81%)',
  changeLabel: 'Up 46.95, 0.81% today',
  prices: [1, 2, 3],
};

it('shows the value and the change with an arrow, read without the arrow', async () => {
  await render(<MarketSummaryCard {...props} />);
  expect(screen.getByRole('header', { name: 'Market overview' })).toBeOnTheScreen();
  expect(screen.getByText(/5,842\.47/)).toBeOnTheScreen();
  expect(screen.getByLabelText('Up 46.95, 0.81% today')).toHaveTextContent(
    /▲\s\+46\.95 \(\+0\.81%\)/,
  );
  expect(screen.queryByRole('button')).toBeNull();
});

it('hides the value while it loads', async () => {
  await render(<MarketSummaryCard {...props} loading />);
  expect(screen.queryByText(/5,842\.47/)).toBeNull();
  expect(screen.getByText('Mini 500 · Simulated index')).toBeOnTheScreen();
});

it('is one button when it leads somewhere', async () => {
  const onPress = jest.fn();
  await render(
    <MarketSummaryCard
      {...props}
      onPress={onPress}
      accessibilityLabel="Mini 500, 5,842.47, up 0.81%"
    />,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Mini 500, 5,842.47, up 0.81%' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('shows a flat change without an arrow', async () => {
  await render(
    <MarketSummaryCard
      {...props}
      direction="flat"
      changeText="0.00 (0.00%)"
      changeLabel="Unchanged today"
    />,
  );
  expect(screen.getByLabelText('Unchanged today')).toHaveTextContent(/^\W?0\.00 \(0\.00%\)\W?$/);
});

it('cannot be pressed while it loads', async () => {
  await render(
    <MarketSummaryCard {...props} loading onPress={jest.fn()} accessibilityLabel="Mini 500" />,
  );
  expect(screen.queryByRole('button')).toBeNull();
});
