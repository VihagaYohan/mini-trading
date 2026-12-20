import type { Section } from '@mini/contracts';

/** A page holds at most this many sections; the API rejects more. */
export const MAX_SECTIONS = 50;

/** Swaps the section at `index` with its neighbour; unchanged at either end. */
export function moveSection(sections: readonly Section[], index: number, direction: -1 | 1) {
  const target = index + direction;
  if (index < 0 || !sections[index] || !sections[target]) return [...sections];
  const next = [...sections];
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
}

/** Inserts a copy with a new id right after the original. */
export function duplicateSection(sections: readonly Section[], index: number, id: string) {
  const original = sections[index];
  if (!original) return { sections: [...sections], copy: null };
  const copy = { ...original, id };
  const next = [...sections];
  next.splice(index + 1, 0, copy);
  return { sections: next, copy };
}

/** Removes a section and picks the one that takes its place, or the new last one. */
export function removeSection(sections: readonly Section[], id: string | null) {
  const index = sections.findIndex((section) => section.id === id);
  const next = sections.filter((section) => section.id !== id);
  return { sections: next, selectedId: next[Math.min(index, next.length - 1)]?.id ?? null };
}
