import type { Preview } from '@storybook/react-native';
import { Stack, ThemeProvider, type Language, type ThemeName } from '@sarwa/ui';
import { darkTheme, lightTheme } from '@sarwa/tokens';
import { View } from 'react-native';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Theme',
      toolbar: {
        icon: 'mirror',
        dynamicTitle: true,
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
      },
    },
    language: {
      description: 'Language and direction',
      toolbar: {
        icon: 'globe',
        dynamicTitle: true,
        items: [
          { value: 'en', title: 'English (LTR)' },
          { value: 'ar', title: 'العربية (RTL)' },
        ],
      },
    },
  },
  initialGlobals: { theme: 'light', language: 'en' },
  parameters: {
    layout: 'fullscreen',
    backgrounds: {
      options: {
        light: { name: 'Light', value: lightTheme.color.bgCanvas },
        dark: { name: 'Dark', value: darkTheme.color.bgCanvas },
      },
    },
  },
  decorators: [
    (Story, { globals }) => {
      const theme = (globals.theme ?? 'light') as ThemeName;
      const language = (globals.language ?? 'en') as Language;
      const colors = theme === 'dark' ? darkTheme.color : lightTheme.color;

      return (
        <ThemeProvider theme={theme} language={language}>
          <View
            style={{
              flex: 1,
              backgroundColor: colors.bgCanvas,
              direction: language === 'ar' ? 'rtl' : 'ltr',
            }}
          >
            <Stack grow gap={12} padding={24}>
              <Story />
            </Stack>
          </View>
        </ThemeProvider>
      );
    },
  ],
};

export default preview;
