import { fireEvent, render, screen } from '@testing-library/react-native';
import { SegmentedControl } from './SegmentedControl.native';

const options = [
  { value: '1d', label: '1D', accessibilityLabel: '1 day' },
  { value: '1w', label: '1W', accessibilityLabel: '1 week' },
] as const;

it('says what is chosen and reports only changes', async () => {
  const onChange = jest.fn();
  await render(
    <SegmentedControl
      accessibilityLabel="Period"
      options={options}
      value="1d"
      onChange={onChange}
    />,
  );
  const day = screen.getByRole('radio', { name: '1 day' });
  expect(day).toBeChecked();
  await fireEvent.press(day);
  expect(onChange).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('radio', { name: '1 week' }));
  expect(onChange).toHaveBeenCalledWith('1w');
});

it('does nothing while disabled', async () => {
  const onChange = jest.fn();
  await render(
    <SegmentedControl
      accessibilityLabel="Period"
      options={options}
      value="1d"
      onChange={onChange}
      disabled
    />,
  );
  await fireEvent.press(screen.getByRole('radio', { name: '1 week' }));
  expect(onChange).not.toHaveBeenCalled();
});
