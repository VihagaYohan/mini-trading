import { darkTheme } from '@sarwa/tokens';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { ThemeProvider } from '../../theme/ThemeProvider.native';
import { Button } from './Button.native';

describe('Button on native', () => {
  it('is a button with a name and calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Retry" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each([{ disabled: true }, { loading: true }])('does nothing with %p', async (props) => {
    const onPress = jest.fn();
    await render(<Button label="Retry" onPress={onPress} {...props} />);
    const button = screen.getByRole('button', { name: 'Retry' });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('has a touch area of at least 44, also when it is small', async () => {
    await render(<Button label="Retry" size="sm" testID="button" />);
    const { style, hitSlop } = screen.getByTestId('button').props;
    expect(StyleSheet.flatten(style).minHeight + 2 * hitSlop).toBeGreaterThanOrEqual(44);
  });

  it('takes its colours from the theme', async () => {
    await render(
      <ThemeProvider theme="dark" language="en">
        <Button label="Retry" testID="button" />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('button')).toHaveStyle({
      backgroundColor: darkTheme.color.brandPrimary,
    });
  });
});

it('keeps a 44 pt target for a link as high as its text', async () => {
  await render(<Button variant="link" label="See all" onPress={() => {}} />);
  const link = screen.getByRole('button', { name: 'See all' });
  expect(link.props.hitSlop).toBeGreaterThan(0);
  expect(link).toHaveStyle({ paddingHorizontal: 0 });
});
