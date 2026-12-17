import type { Preview } from '@storybook/react-vite';
import { ThemeProvider, type Language, type ThemeName } from '../src';
import './fonts.css';
import '../src/styles.css';
import './preview.css';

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
    // The widths of the design's frames, one per size class.
    viewport: {
      options: {
        phone: { name: 'Phone (390)', type: 'mobile', styles: { width: '390px', height: '844px' } },
        tablet: {
          name: 'Tablet (820)',
          type: 'tablet',
          styles: { width: '820px', height: '1180px' },
        },
        desktop: {
          name: 'Desktop (1440)',
          type: 'desktop',
          styles: { width: '1440px', height: '900px' },
        },
      },
    },
    // Shown in the Accessibility panel. test/stories.test.tsx runs the same rules, except colours.
    a11y: { test: 'todo' },
  },
  decorators: [
    (Story, { globals }) => (
      <ThemeProvider theme={globals.theme as ThemeName} language={globals.language as Language}>
        <main className="story-canvas">
          <Story />
        </main>
      </ThemeProvider>
    ),
  ],
};

export default preview;
