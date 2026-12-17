import { composeStories, setProjectAnnotations } from '@storybook/react-vite';
import { cleanup, render } from '@testing-library/react';
import type { ComponentType } from 'react';
import { afterEach, expect, it } from 'vitest';
import * as preview from '../.storybook/preview';

setProjectAnnotations(preview.default);
afterEach(cleanup);

const files = import.meta.glob<Parameters<typeof composeStories>[0]>('../src/**/*.stories.tsx', {
  eager: true,
});

const cases = Object.entries(files).flatMap(([file, module]) =>
  (['light', 'dark'] as const).flatMap((theme) =>
    (['en', 'ar'] as const).flatMap((language) => {
      const stories = composeStories(module, { initialGlobals: { theme, language } });
      return Object.entries(stories).map(([name, Story]) => ({
        title: `${file.split('/').at(-1)} ${name}, ${theme}, ${language}`,
        Story: Story as ComponentType,
        theme,
        language,
      }));
    }),
  ),
);

it.each(cases)('$title', ({ Story, theme, language }) => {
  const { container } = render(<Story />);
  expect(container.querySelector(`[data-theme=${theme}][lang=${language}] main`)).not.toBeNull();
  expect(container.textContent).not.toBe('');
});
