/** Steps of the spacing scale in the design. */
export type Space = 0 | 2 | 4 | 8 | 12 | 16 | 20 | 24 | 32 | 40 | 48 | 64;

/** Heights from the design. Smaller controls get a larger touch area. */
export const controlHeight = { sm: 36, md: 48, lg: 56 } as const;
export const touchTarget = 44;

/** From this width on, dialogs are centred (the `medium` size class). */
export const mediumWidth = 600;

/** The one shadow of the design. The colour differs per theme. */
export const raisedShadow = (color: string) => `0px 6px 20px ${color}`;
