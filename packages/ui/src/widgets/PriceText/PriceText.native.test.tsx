import { lightTheme } from '@sarwa/tokens';
import { act, render, screen } from '@testing-library/react-native';
import { FLASH_DURATION } from '../../internal/useFlash';
import { PriceText } from '.';

afterEach(() => jest.useRealTimers());

it('flashes for a short time when the price changes', async () => {
  jest.useFakeTimers();
  const { rerender } = await render(<PriceText text="$10" value={10} testID="price" />);
  await rerender(<PriceText text="$11" value={11} testID="price" />);
  const background = () => screen.getByTestId('price').parent;
  expect(background()).toHaveStyle({ backgroundColor: lightTheme.color.priceFlashUp });
  await act(() => jest.advanceTimersByTime(FLASH_DURATION));
  expect(background()).toHaveStyle({ backgroundColor: 'transparent' });
});
