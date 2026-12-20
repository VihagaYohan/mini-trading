/**
 * Draws the app icon and splash from the design ("App icon", "Splash · 390"): the leaf mark on the
 * brand green. Colours come from @sarwa/tokens, the leaf from lucide and the wordmark from the
 * display font (Fraunces), so the assets follow all three.
 *
 *   node apps/mobile/scripts/brand-assets.mjs
 *
 * Playwright comes from the web app's dev dependencies; the mobile app does not need it.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const require = createRequire(resolve(root, 'package.json'));
const { chromium } = createRequire(resolve(root, '../web/package.json'))('@playwright/test');
const theme = readFileSync(resolve(root, '../../packages/tokens/generated/theme.ts'), 'utf8');
// `theme.ts` lists the light theme first, then the dark one.
const [lightTokens, darkTokens] = theme.split('"bgCanvas"').slice(1);
const token = (name, block = lightTokens) =>
  block.match(new RegExp(`"${name}": "(#[0-9a-f]{6})"`))[1];

const green = token('brandSurface'); // the same green in both themes
const onGreen = token('brandOnPrimary');
const lime = token('brandPrimary', darkTokens);
const darkText = token('textPrimary', darkTokens);
const fraunces = readFileSync(
  require.resolve('@fontsource/fraunces/files/fraunces-latin-400-normal.woff2'),
).toString('base64');

// lucide `leaf`, 24×24, stroke 2: the same icon the app shows.
const leaf = (color) =>
  `<g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"/>
    <path d="M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"/>
  </g>`;

/** A square of `size` px with the leaf at `share` of its width, on `background` (or clear). */
const icon = (size, share, color, background) => {
  const mark = size * share;
  const offset = (size - mark) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    ${background ? `<rect width="100%" height="100%" fill="${background}"/>` : ''}
    <g transform="translate(${offset} ${offset}) scale(${mark / 24})">${leaf(color)}</g>
  </svg>`;
};

/**
 * The splash lockup from "Splash · 390": a 72 leaf, 18 gap, "Mini Trade" in Fraunces 42, drawn at
 * `scale`× on a clear background (the native splash paints the colour behind it).
 */
const lockup = (scale, leafColor, textColor) => {
  const width = 215 * scale;
  const height = (72 + 18 + 52) * scale;
  const mark = 72 * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <g transform="translate(${(width - mark) / 2} 0) scale(${mark / 24})">${leaf(leafColor)}</g>
    <text x="50%" y="${(72 + 18 + 42) * scale}" text-anchor="middle" fill="${textColor}"
      font-family="Fraunces" font-size="${42 * scale}">Mini Trade</text>
  </svg>`;
};

const assets = [
  // The design's icon: a 152 leaf in 256, on green. iOS rounds the corners itself.
  ['assets/images/icon.png', icon(1024, 152 / 256, onGreen, green)],
  // iOS 18 dark icon: clear background (iOS paints its own dark one) and the dark theme's lime leaf.
  ['assets/images/icon-dark.png', icon(1024, 152 / 256, lime)],
  // iOS 18 tinted icon: a grayscale mark on black that iOS colours with the user's tint.
  ['assets/images/icon-tinted.png', icon(1024, 152 / 256, '#ffffff', '#000000')],
  // Android keeps the middle 66% of the foreground visible; the leaf sits inside it.
  ['assets/images/android-icon-foreground.png', icon(1024, 0.42, onGreen)],
  ['assets/images/android-icon-background.png', icon(1024, 0, onGreen, green)],
  ['assets/images/android-icon-monochrome.png', icon(1024, 0.42, '#000000')],
  // Android 12+ splash: only the leaf, since the system masks the splash icon to a circle.
  ['assets/images/splash-icon.png', icon(512, 1, onGreen)],
  ['assets/images/splash-icon-dark.png', icon(512, 1, lime)],
  // iOS splash: the full lockup from the design.
  ['assets/images/splash-lockup.png', lockup(4, onGreen, onGreen)],
  ['assets/images/splash-lockup-dark.png', lockup(4, lime, darkText)],
  ['assets/images/favicon.png', icon(48, 0.6, onGreen, green)],
];

// Set CHROMIUM_PATH to use a Chromium that is already installed.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage();
for (const [file, markup] of assets) {
  const width = Number(markup.match(/width="(\d+)"/)[1]);
  const height = Number(markup.match(/height="(\d+)"/)[1]);
  await page.setViewportSize({ width, height });
  await page.setContent(
    `<style>@font-face{font-family:Fraunces;src:url(data:font/woff2;base64,${fraunces}) format('woff2')}</style>
    <body style="margin:0;background:transparent">${markup}</body>`,
  );
  await page.evaluate("document.fonts.load('42px Fraunces')"); // runs in the page
  await page.locator('svg').screenshot({ path: resolve(root, file), omitBackground: true });
  console.log(`wrote ${file}`);
}
await browser.close();
