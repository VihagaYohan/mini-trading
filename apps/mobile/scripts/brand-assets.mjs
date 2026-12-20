/**
 * Draws the app icon and splash from the design ("App icon", "Splash · 390"): the leaf mark on the
 * brand green. Colours come from @sarwa/tokens and the leaf from lucide, so the assets follow both.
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
const { chromium } = createRequire(resolve(root, '../web/package.json'))('@playwright/test');
const theme = readFileSync(resolve(root, '../../packages/tokens/generated/theme.ts'), 'utf8');
const token = (name) => theme.match(new RegExp(`"${name}": "(#[0-9a-f]{6})"`))[1];
const green = token('brandPrimary');
const light = token('brandOnPrimary');

// lucide `leaf`, 24×24, stroke 2: the same icon the app shows.
const leaf = (color) =>
  `<g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"/>
    <path d="M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"/>
  </g>`;

/** A square of `size` px with the leaf at `share` of its width, on `background` (or clear). */
const svg = (size, share, color, background) => {
  const mark = size * share;
  const offset = (size - mark) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    ${background ? `<rect width="100%" height="100%" fill="${background}"/>` : ''}
    <g transform="translate(${offset} ${offset}) scale(${mark / 24})">${leaf(color)}</g>
  </svg>`;
};

const assets = [
  // The design's icon: a 152 leaf in 256, on green. iOS rounds the corners itself.
  ['assets/images/icon.png', svg(1024, 152 / 256, light, green)],
  // Android keeps the middle 66% of the foreground visible; the leaf sits inside it.
  ['assets/images/android-icon-foreground.png', svg(1024, 0.42, light)],
  ['assets/images/android-icon-background.png', svg(1024, 0, light, green)],
  ['assets/images/android-icon-monochrome.png', svg(1024, 0.42, '#000000')],
  // The splash shows the leaf on the green background set in app.config.ts.
  ['assets/images/splash-icon.png', svg(512, 1, light)],
  ['assets/images/favicon.png', svg(48, 0.6, light, green)],
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, markup] of assets) {
  const size = Number(markup.match(/width="(\d+)"/)[1]);
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0;background:transparent">${markup}</body>`);
  await page.locator('svg').screenshot({ path: resolve(root, file), omitBackground: true });
  console.log(`wrote ${file}`);
}
await browser.close();
