import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { MarketMovers } from '.';
import { rowsOf, sampleRows } from '../samples';

afterEach(cleanup);

it('switches between gainers and losers', async () => {
  const onDirectionChange = vi.fn();
  render(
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
  await userEvent.click(screen.getByRole('radio', { name: 'Losers' }));
  expect(onDirectionChange).toHaveBeenCalledWith('losers');
  expect(screen.getByRole('list', { name: 'Gainers' })).toBeTruthy();
});
