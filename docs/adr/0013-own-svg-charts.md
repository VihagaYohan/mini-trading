# ADR 0013: draw the price charts ourselves with SVG

- Status: accepted
- Date: 2026-12-18

## Context

The app has two charts: a small line in each stock row, and one line with an area, a crosshair and a tooltip on the stock page. They must look and behave the same on web and native, stay left to right on Arabic pages, follow the theme, and work with the keyboard and screen readers. The API sends at most a few hundred points per range.

## Decision

No chart library. One file in `@sarwa/ui` turns points into SVG paths and finds the point nearest to a finger. The web draws the paths with `<svg>`, native with `react-native-svg`, which the icons already need.

## Alternatives considered

- **Lightweight Charts (TradingView) on the web:** made for trading, with zoom, candles and price scales. But it draws on a canvas, so colours do not follow our CSS variables and screen readers see nothing. It needs a web view on native.
- **Victory Native with Skia on native:** smooth with thousands of points. It adds Skia, Reanimated and Gesture Handler to the library's requirements for a single line.
- **Recharts on the web:** SVG and React, but web only, so there would still be two charts to keep equal.
- **d3-shape and d3-scale:** we would use two functions of it, about 20 lines.

## Consequences

- One set of tests covers the shape of both charts, and no chart code is downloaded.
- Zoom, candles, indicators or thousands of points would need a library. Then only the inside of `PriceChart` changes, since its props are plain points and texts.
- Gestures on native use React Native's own touch system. Dragging over the chart inside a scrolling screen has to be checked on a device in Phase 4.
