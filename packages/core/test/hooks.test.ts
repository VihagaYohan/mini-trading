// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react';
import { createElement, type Context, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createAuthClient, useSession } from '../src/auth';
import {
  FLAG_DEFAULTS,
  type FeatureFlags,
  FeatureFlagsContext,
  type FlagKey,
  createMemoryFlags,
  createPostHogFlags,
  isFlagOn,
  useFlag,
} from '../src/flags';
import { WindowSizeContext, sizeClassOf, useSizeClass } from '../src/size';

const provide =
  <T>(context: Context<T>, value: T) =>
  ({ children }: { children: ReactNode }) =>
    createElement(context.Provider, { value }, children);

describe('feature flags', () => {
  it('use their defaults without a provider and on the server', () => {
    for (const key of Object.keys(FLAG_DEFAULTS) as FlagKey[]) {
      expect(renderHook(() => useFlag(key)).result.current).toBe(key === 'arabic-language');
    }
    const Page = () => createElement('p', null, String(useFlag('price-alerts')));
    const flags = createMemoryFlags({ 'price-alerts': true });
    const page = createElement(FeatureFlagsContext.Provider, { value: flags }, createElement(Page));
    expect(renderToString(page)).toBe('<p>false</p>');
  });

  it('follow changes until the component leaves', () => {
    const flags = createMemoryFlags();
    const subscribe = vi.spyOn(flags, 'subscribe');
    const wrapper = provide<FeatureFlags | null>(FeatureFlagsContext, flags);
    const { result, rerender, unmount } = renderHook(() => useFlag('cms-home'), { wrapper });
    expect(result.current).toBe(false);
    act(() => flags.set('cms-home', true));
    expect(result.current).toBe(true);
    rerender();
    expect(subscribe).toHaveBeenCalledOnce();
    unmount();
    flags.set('cms-home', false);
    expect(result.current).toBe(true);
  });

  it('keep the default when the provider fails, and unknown flags off', () => {
    const broken: FeatureFlags = {
      read: () => {
        throw new Error('Not ready');
      },
      subscribe: () => () => {},
    };
    expect(isFlagOn(broken, 'arabic-language')).toBe(true);
    expect(isFlagOn(broken, 'cms-home')).toBe(false);
    expect(isFlagOn(null, 'from-the-cms')).toBe(false);
    expect(isFlagOn(null, 'toString')).toBe(false);
  });

  it('give PostHog the default for the time before flags are loaded', () => {
    const loaded: Record<string, boolean> = {};
    let notify = () => {};
    const stop = vi.fn();
    // Like the mobile SDK, which answers false when it has no flags and no default.
    const flags = createPostHogFlags({
      isFeatureEnabled: (key, { defaultValue }) => loaded[key] ?? defaultValue ?? false,
      onFeatureFlags: (callback) => {
        notify = callback;
        return stop;
      },
    });
    const wrapper = provide<FeatureFlags | null>(FeatureFlagsContext, flags);
    const { result, unmount } = renderHook(() => useFlag('arabic-language'), { wrapper });
    expect(result.current).toBe(true);
    loaded['arabic-language'] = false;
    act(() => notify());
    expect(result.current).toBe(false);
    unmount();
    expect(stop).toHaveBeenCalledOnce();
  });
});

describe('size classes', () => {
  it.each([
    [0, 'compact'],
    [390, 'compact'],
    [599.9, 'compact'],
    [600, 'medium'],
    [820, 'medium'],
    [1024, 'medium'],
    [1025, 'expanded'],
    [1440, 'expanded'],
  ] as const)('%d is %s', (width, expected) => {
    expect(sizeClassOf(width)).toBe(expected);
  });

  it('render again only when the class changes', () => {
    let width = 390;
    const listeners = new Set<() => void>();
    const wrapper = provide(WindowSizeContext, {
      width: () => width,
      subscribe(listener: () => void) {
        listeners.add(listener);
        return () => void listeners.delete(listener);
      },
    } as never);
    const render = vi.fn(useSizeClass);
    const { result, unmount } = renderHook(render, { wrapper });
    const resize = (next: number) =>
      act(() => {
        width = next;
        listeners.forEach((listener) => listener());
      });
    resize(500);
    expect(render).toHaveBeenCalledOnce();
    resize(1180);
    expect(result.current).toBe('expanded');
    expect(render).toHaveBeenCalledTimes(2);
    unmount();
    expect(listeners.size).toBe(0);
  });

  it('need a provider', () => {
    const Page = () => createElement('p', null, useSizeClass());
    expect(() => renderToString(createElement(Page))).toThrow('WindowSizeContext');
  });
});

it('shows who is signed in', async () => {
  const auth = createAuthClient({
    platform: 'web',
    storage: { read: async () => null, write: async () => {}, clear: async () => {} },
    post: () => ({
      response: Promise.resolve({ status: 401, text: async () => '' }),
      cancel: () => {},
    }),
    after: () => () => {},
  });
  const { result } = renderHook(() => useSession(auth));
  expect(result.current.status).toBe('unknown');
  await act(() => auth.restore());
  expect(result.current.status).toBe('guest');
});
