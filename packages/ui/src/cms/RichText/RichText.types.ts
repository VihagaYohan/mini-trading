/** Same shape as `RichTextSpan` in contracts, from `parseRichText`. */
export type RichTextSpan =
  | { type: 'text'; text: string; bold: boolean }
  | { type: 'link'; text: string; url: string; bold: boolean };

export interface RichTextProps {
  /** Paragraphs, as `parseRichText` returns them for the current language. */
  blocks: readonly (readonly RichTextSpan[])[];
  /**
   * Opens a link. The app decides how (an in-app browser on mobile, a new tab on web) and checks it
   * against its allowlist; the widget never opens anything itself.
   */
  onLinkPress: (url: string) => void;
  testID?: string;
}
