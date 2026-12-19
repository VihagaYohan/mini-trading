import { render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@sarwa/ui';
import { lightTheme } from '@sarwa/tokens';
import { expect, it, jest } from '@jest/globals';
import { StyleSheet, Text } from 'react-native';

import { AdaptiveShell } from './AdaptiveShell';

let mockSizeClass = 'compact';
jest.mock('@mini/core/size', () => ({ useSizeClass: () => mockSizeClass }));
jest.mock('expo-router', () => ({
  usePathname: () => '/markets',
  useRouter: () => ({ navigate: jest.fn() }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 47, bottom: 34, left: 0, right: 0 }),
}));
jest.mock('@/providers/i18n', () => ({ useAppI18n: () => ({ t: (key: string) => key }) }));

const paddingBottom = (testID: string) =>
  StyleSheet.flatten(screen.getByTestId(testID).props.style).paddingBottom;

const shell = () =>
  render(
    <ThemeProvider theme="light" language="en">
      <AdaptiveShell>
        <Text>Screen</Text>
      </AdaptiveShell>
    </ThemeProvider>,
  );

it('puts the bottom inset below the tab bar on a phone', async () => {
  mockSizeClass = 'compact';
  await shell();
  expect(paddingBottom('adaptive-tabs')).toBe(lightTheme.space[12] + 34);
  expect(paddingBottom('adaptive-content')).toBe(0);
});

it('puts the bottom inset below the content next to the sidebar', async () => {
  mockSizeClass = 'expanded';
  await shell();
  expect(screen.queryByTestId('adaptive-tabs')).toBeNull();
  expect(paddingBottom('adaptive-content')).toBe(34);
});
