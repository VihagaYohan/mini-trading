import { darkTheme, lightTheme } from '@sarwa/tokens';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '../../theme/ThemeProvider.native';
import { Input } from './Input.native';

it('has its label as name and reports what is typed', async () => {
  const onChange = jest.fn();
  await render(<Input label="Headline" value="" onChange={onChange} />);
  await fireEvent.changeText(screen.getByLabelText('Headline'), 'Hello');
  expect(onChange).toHaveBeenCalledWith('Hello');
});

it('shows the error instead of the hint and tells screen readers', async () => {
  await render(
    <Input label="Headline" value="Hi" onChange={jest.fn()} hint="Up to 60" error="Too short" />,
  );
  expect(screen.queryByText('Up to 60')).toBeNull();
  expect(screen.getByText('Too short')).toHaveStyle({ color: lightTheme.color.statusDanger });
  expect(screen.getByLabelText('Headline').props.accessibilityHint).toBe('Too short');
});

it('can be cleared while there is text', async () => {
  const onChange = jest.fn();
  const field = (value: string) => (
    <Input label="Search" type="search" value={value} onChange={onChange} clearLabel="Clear" />
  );
  const { rerender } = await render(field('AAPL'));
  await fireEvent.press(screen.getByRole('button', { name: 'Clear' }));
  expect(onChange).toHaveBeenCalledWith('');
  await rerender(field(''));
  expect(screen.queryByRole('button')).toBeNull();
});

it('starts at the right in Arabic, but keeps numbers left to right', async () => {
  await render(
    <ThemeProvider theme="light" language="ar">
      <Input label="السعر" type="number" value="1.5" onChange={jest.fn()} testID="price" />
      <Input label="العنوان" value="" onChange={jest.fn()} testID="title" />
    </ThemeProvider>,
  );
  expect(screen.getByTestId('price')).toHaveStyle({ textAlign: 'right', writingDirection: 'ltr' });
  expect(screen.getByTestId('title')).toHaveStyle({ textAlign: 'right', writingDirection: 'rtl' });
});

it('hides a password and lets the password manager fill it', async () => {
  await render(<Input label="Password" type="password" value="secret" onChange={jest.fn()} />);
  const input = screen.getByLabelText('Password');
  expect(input.props.secureTextEntry).toBe(true);
  expect(input.props.autoComplete).toBe('current-password');
  expect(input.props.autoCorrect).toBe(false);
});

it('opens the keyboard and paints the placeholder in the app theme', async () => {
  await render(
    <ThemeProvider theme="dark" language="en">
      <Input label="Search" value="" onChange={jest.fn()} placeholder="Search" testID="field" />
    </ThemeProvider>,
  );
  const field = screen.getByTestId('field');
  expect(field.props.keyboardAppearance).toBe('dark');
  expect(field.props.placeholderTextColor).toBe(darkTheme.color.textMuted);
});
