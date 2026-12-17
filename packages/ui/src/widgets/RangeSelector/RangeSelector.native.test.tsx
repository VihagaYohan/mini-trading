import { fireEvent, render, screen } from '@testing-library/react-native';
import { chartRanges, RangeSelector } from '.';

const names = { '1D': '1 day', '1W': '1 week', '1M': '1 month', '1Y': '1 year', '5Y': '5 years' };

it('offers all ranges with their full names', async () => {
  const onChange = jest.fn();
  await render(
    <RangeSelector accessibilityLabel="Range" names={names} value="1D" onChange={onChange} />,
  );
  expect(screen.getAllByRole('radio')).toHaveLength(chartRanges.length);
  await fireEvent.press(screen.getByRole('radio', { name: '5 years' }));
  expect(onChange).toHaveBeenCalledWith('5Y');
});
