import type { Section } from '@mini/contracts';
import { describe, expect, it } from 'vitest';

import { duplicateSection, moveSection, removeSection } from './section-list';

const section = (id: string) =>
  ({ id, widget: 'spacer', version: 1, props: {}, data: null, actions: {} }) as unknown as Section;
const ids = (sections: readonly Section[]) => sections.map((item) => item.id);
const list = [section('a'), section('b'), section('c')];

describe('section list', () => {
  it('moves a section and stops at either end', () => {
    expect(ids(moveSection(list, 1, -1))).toEqual(['b', 'a', 'c']);
    expect(ids(moveSection(list, 2, 1))).toEqual(['a', 'b', 'c']);
    expect(ids(moveSection(list, -1, 1))).toEqual(['a', 'b', 'c']);
  });

  it('puts a copy right after the original', () => {
    const { sections, copy } = duplicateSection(list, 0, 'a2');
    expect(ids(sections)).toEqual(['a', 'a2', 'b', 'c']);
    expect(copy?.id).toBe('a2');
  });

  it('selects the next section after a removal, or the last one', () => {
    expect(removeSection(list, 'b')).toMatchObject({ selectedId: 'c' });
    expect(removeSection(list, 'c')).toMatchObject({ selectedId: 'b' });
    expect(removeSection([section('a')], 'a')).toEqual({ sections: [], selectedId: null });
  });
});
