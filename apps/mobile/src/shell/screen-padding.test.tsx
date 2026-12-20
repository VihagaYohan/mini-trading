import { renderHook } from '@testing-library/react-native';
import { lightTheme } from '@sarwa/tokens';
import { expect, it, jest } from '@jest/globals';

import { useScreenPadding } from './screen-padding';

const mockSizeClass = { value: 'compact' };
jest.mock('@mini/core/size', () => ({ useSizeClass: () => mockSizeClass.value }));

it('uses the phone margin on compact screens and the tablet margin above', async () => {
  const { result, rerender } = await renderHook(() => useScreenPadding());
  expect(result.current.padding).toBe(lightTheme.space[20]);
  mockSizeClass.value = 'medium';
  await rerender({});
  expect(result.current.padding).toBe(lightTheme.space[32]);
});
