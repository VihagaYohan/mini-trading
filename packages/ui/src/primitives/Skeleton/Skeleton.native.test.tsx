import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Animated } from 'react-native';
import { lightTheme } from '@sarwa/tokens';
import { alpha } from '../../internal/alpha';
import { Skeleton } from './Skeleton.native';

afterEach(() => jest.restoreAllMocks());

it.each([
  ['moves', false, 1],
  ['stands still for reduced motion', true, 0],
])('%s', async (_, reduced, loops) => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduced);
  const loop = jest.spyOn(Animated, 'loop');
  await render(<Skeleton testID="skeleton" />);
  await act(async () => {});
  expect(loop).toHaveBeenCalledTimes(loops);
  // Hidden from screen readers.
  expect(screen.getByTestId('skeleton', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.queryByTestId('skeleton', { includeHiddenElements: false })).toBeNull();
});

it('is a faint shape of the text colour on a brand card', async () => {
  await render(<Skeleton onBrandSurface testID="skeleton" />);
  expect(screen.getByTestId('skeleton', { includeHiddenElements: true })).toHaveStyle({
    backgroundColor: alpha(lightTheme.color.brandOnSurface, 0.2),
  });
});
