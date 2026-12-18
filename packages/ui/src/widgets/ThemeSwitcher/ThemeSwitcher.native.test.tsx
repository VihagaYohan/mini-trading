import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeSwitcher } from '.';

const labels = { light: 'Light', dark: 'Dark', system: 'System' };

it('offers light, dark and system, and reports the choice', async () => {
  const onChange = jest.fn();
  await render(
    <ThemeSwitcher accessibilityLabel="Theme" labels={labels} value="light" onChange={onChange} />,
  );
  expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
  await fireEvent.press(screen.getByRole('radio', { name: 'System' }));
  expect(onChange).toHaveBeenCalledWith('system');
});
