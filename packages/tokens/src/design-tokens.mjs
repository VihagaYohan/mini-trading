// Turns design/out/tokens.json (OpenPencil variables) into Style Dictionary token trees.
import { fontFamily } from './fonts.mjs';

/**
 * @typedef {{ modes: string[], fontFamilies: string[], variables: Record<string, Record<string, string | number>> }} Design
 * @typedef {'color' | 'space' | 'radius' | 'motion' | 'elevation' | 'fontSize'} Category
 */

export const MODES = /** @type {const} */ (['Light', 'Dark']);

const COLOR_GROUPS = ['bg', 'text', 'border', 'brand', 'price', 'status', 'chart', 'star', 'nav'];
const NUMBER_GROUPS = ['space', 'radius', 'motion', 'elevation'];
/** The design names its type scale without a common group. */
const FONT_SIZES = [
  'display',
  'title.lg',
  'title.md',
  'body.lg',
  'body.md',
  'label',
  'caption',
  'mono.price',
];

/**
 * `bg.surfaceRaised` → `['color', 'bg', 'surfaceRaised']`. OpenPencil's MCP refuses dots in new
 * names, so `nav/selected` is read the same as `nav.selected`.
 * @param {string} designName
 * @returns {[Category, ...string[]]}
 */
export function tokenPath(designName) {
  const name = designName.replaceAll('/', '.');
  const parts = name.split('.');
  const group = parts[0] ?? '';
  if (FONT_SIZES.includes(name)) return ['fontSize', ...parts];
  if (COLOR_GROUPS.includes(group)) return ['color', ...parts];
  if (NUMBER_GROUPS.includes(group)) {
    return [/** @type {Category} */ (group), ...parts.slice(1)];
  }
  throw new Error(`Design variable "${name}" has no token category. Add it to design-tokens.mjs.`);
}

/**
 * @param {Design} design
 * @param {typeof MODES[number]} mode
 */
export function toTokenTree(design, mode) {
  const unknownFonts = design.fontFamilies.filter(
    (family) => !Object.values(fontFamily).includes(family),
  );
  if (unknownFonts.length) {
    throw new Error(`Fonts without a role in fonts.mjs: ${unknownFonts.join(', ')}`);
  }

  /** @type {Record<string, any>} */
  const tree = {};
  /** Token path → design name, so that `nav/selected` and `nav.selected` cannot both exist. */
  const seen = new Map();
  for (const [name, values] of Object.entries(design.variables)) {
    const path = tokenPath(name);
    const key = path.join('.');
    if (seen.has(key)) {
      throw new Error(
        `Design variables "${seen.get(key)}" and "${name}" are the same token. Rename one.`,
      );
    }
    seen.set(key, name);
    const value = values[mode];
    const expected = path[0] === 'color' ? 'string' : 'number';
    if (typeof value !== expected) {
      throw new Error(`Design variable "${name}" needs a ${expected} in ${mode}, got ${value}`);
    }
    let node = tree;
    for (const key of path) node = node[key] ??= {};
    node.value = value;
  }
  return tree;
}
