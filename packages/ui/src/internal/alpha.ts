/** A token colour with an opacity from 0 to 1. Replaces the opacity it may have. */
export const alpha = (color: string, opacity: number) =>
  `${color.slice(0, 7)}${Math.round(opacity * 255)
    .toString(16)
    .padStart(2, '0')}`;

/** The soft background behind a status colour. On the web: the classes that end in `/10`. */
export const TINT = 0.1;
