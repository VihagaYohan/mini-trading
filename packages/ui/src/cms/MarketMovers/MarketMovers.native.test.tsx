import { fireEvent, render, screen } from '@testing-library/react-native';
import { MarketMovers } from '.';
import { rowsOf, sampleRows } from '../samples';

it('switches between gainers and losers', async () => {
  const onDirectionChange = jest.fn();
  await render(
    <MarketMovers
      tabs={[
        { value: 'gainers', label: 'Gainers' },
        { value: 'losers', label: 'Losers' },
      ]}
      tabsLabel="Top movers"
      direction="gainers"
      onDirectionChange={onDirectionChange}
      list={{ accessibilityLabel: 'Gainers', loadingLabel: 'Loading', ...rowsOf(sampleRows) }}
    />,
  );
  expect(screen.getByRole('radio', { name: 'Gainers' })).toBeChecked();
  await fireEvent.press(screen.getByRole('radio', { name: 'Losers' }));
  expect(onDirectionChange).toHaveBeenCalledWith('losers');
});
