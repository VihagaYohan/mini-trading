import type { PageContent } from '@mini/contracts';

export function sectionChanges(draft: PageContent, published: PageContent | null) {
  const previous = new Map(
    published?.sections.map((section, index) => [section.id, { section, index }]),
  );
  const ids = new Set(draft.sections.map((section) => section.id));
  return {
    added: draft.sections.filter((section) => !previous.has(section.id)).length,
    removed: [...previous.keys()].filter((id) => !ids.has(id)).length,
    edited: draft.sections.filter((section, index) => {
      const old = previous.get(section.id);
      return (
        old && (old.index !== index || JSON.stringify(old.section) !== JSON.stringify(section))
      );
    }).length,
  };
}
