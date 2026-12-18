/** A token colour with an opacity from 0 to 1. Replaces the opacity it may have. */
export const alpha = (color: string, opacity: number) =>
  `${color.slice(0, 7)}${Math.round(opacity * 255)
    .toString(16)
    .padStart(2, '0')}`;

/** The soft background behind a status colour. On the web: the classes that end in `/10`. */
export const TINT = 0.1;
/** The selected row of a list. On the web: `/50`. With the full colour, a red change is too faint. */
export const SELECTED = 0.5;
