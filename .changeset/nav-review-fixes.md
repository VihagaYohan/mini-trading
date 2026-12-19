---
'@sarwa/ui': minor
'@sarwa/tokens': patch
---

`TabBar` takes `bottomInset` (native) and keeps clear of the home indicator on web. A pressed `brand` card dims instead of getting an outline, `Skeleton` has `onBrandSurface` for the brand card, the `Sidebar` mark stays dark green in dark mode, and **breaking:** Sparkline's `onBrand` is renamed `onBrandSurface`. The token build fails when two design names are the same token.
