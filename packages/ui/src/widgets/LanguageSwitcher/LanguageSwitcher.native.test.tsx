import { fireEvent, render, screen } from '@testing-library/react-native';
import { LanguageSwitcher } from '.';

it('names each language in itself', async () => {
  const onChange = jest.fn();
  await render(<LanguageSwitcher accessibilityLabel="Language" value="en" onChange={onChange} />);
  await fireEvent.press(screen.getByRole('radio', { name: 'العربية' }));
  expect(onChange).toHaveBeenCalledWith('ar');
});
