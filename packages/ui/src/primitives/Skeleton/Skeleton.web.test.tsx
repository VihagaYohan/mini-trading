import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Skeleton } from '.';

afterEach(cleanup);

it('is skipped by screen readers and stops for reduced motion', () => {
  render(<Skeleton testID="skeleton" />);
  const skeleton = screen.getByTestId('skeleton');
  expect(skeleton.getAttribute('aria-hidden')).toBe('true');
  expect(skeleton.className).toContain('ui:motion-reduce:animate-none');
});

it('keeps a circle round', () => {
  render(<Skeleton shape="circle" width={24} height={99} testID="skeleton" />);
  const { width, height } = screen.getByTestId('skeleton').style;
  expect([width, height]).toEqual(['24px', '24px']);
});
