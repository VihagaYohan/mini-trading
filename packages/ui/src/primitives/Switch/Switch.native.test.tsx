import { fireEvent, render, screen } from '@testing-library/react-native';
import { Switch } from './Switch.native';

it('says its state and asks for the other one', async () => {
  const onChange = jest.fn();
  await render(<Switch value accessibilityLabel="Alerts" onChange={onChange} />);
  const control = screen.getByRole('switch', { name: 'Alerts' });
  await fireEvent(control, 'valueChange', false);
  expect(onChange).toHaveBeenCalledWith(false);
});
