import type { Section } from '@mini/contracts';

/** What every inspector tab gets: the section, and a way to change it. */
export type SectionEditorProps = { section: Section; onChange: (section: Section) => void };
