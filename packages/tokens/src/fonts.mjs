// The design has no font variables, so each family gets its role here.
// The build fails when the design uses a family that is missing from this list.

export const fontFamily = {
  display: 'Fraunces',
  displayArabic: 'Amiri',
  body: 'Plus Jakarta Sans',
  bodyArabic: 'IBM Plex Sans Arabic',
  /** Chart axis labels and small data. */
  chart: 'Inter',
};

/** Web stacks: the browser falls through to the Arabic family per character. */
export const webFontStack = {
  display: [fontFamily.display, fontFamily.displayArabic, 'serif'],
  body: [fontFamily.body, fontFamily.bodyArabic, 'system-ui', 'sans-serif'],
  chart: [fontFamily.chart, fontFamily.bodyArabic, 'system-ui', 'sans-serif'],
};
