import type { SizeClass } from './size';

export type NavigationSurface = 'tabs' | 'rail' | 'sidebar';

export interface AdaptiveNavigation {
  surface: NavigationSurface;
  splitView: boolean;
}

/** Maps the shared window contract to the mobile navigation composition. */
export function adaptiveNavigationOf(sizeClass: SizeClass): AdaptiveNavigation {
  switch (sizeClass) {
    case 'compact':
      return { surface: 'tabs', splitView: false };
    case 'medium':
      return { surface: 'rail', splitView: false };
    case 'expanded':
      return { surface: 'sidebar', splitView: true };
  }
}
