import { describe, expect, it } from 'vitest';
import { findProblems } from '../src/i18n/check';
import { namespaces } from '../src/i18n/messages';

const check = (en: Record<string, string>, ar: Record<string, string>) =>
  findProblems({ en: { common: en }, ar: { common: ar } });

const english = { 'common.days_one': '{{count}} day', 'common.days_other': '{{count}} days' };
const arabic = {
  'common.days_zero': 'لا أيام',
  'common.days_one': 'يوم واحد',
  'common.days_two': 'يومان',
  'common.days_few': '{{count}} أيام',
  'common.days_many': '{{count}} يومًا',
  'common.days_other': '{{count}} يوم',
};

describe('i18n:check', () => {
  it('accepts the built-in texts', () => {
    expect(findProblems(namespaces)).toEqual([]);
  });

  it('accepts different plural forms per language', () => {
    expect(check(english, arabic)).toEqual([]);
  });

  it('lists every key that exists in one language only', () => {
    const shared = { 'common.ok': 'OK' };
    expect(check({ ...shared, 'common.a': 'A' }, { ...shared, 'common.b': 'ب' })).toEqual([
      'common.a: missing in Arabic',
      'common.b: missing in English',
    ]);
  });

  it('names missing plural forms', () => {
    const { 'common.days_two': two, 'common.days_few': few, ...rest } = arabic;
    expect([two, few]).not.toContain(undefined);
    expect(check(english, rest)).toEqual(['common.days: missing plural forms: ar _two, ar _few']);
    expect(check(english, { 'common.days': 'أيام' })).toEqual([
      'common.days: plural in one language only',
    ]);
  });

  it.each([
    ['a lost placeholder', 'Hi {{name}}', 'مرحبًا', 'same {{placeholders}}'],
    ['a blank text', 'Hi', ' ', 'Text is missing'],
    ['Arabic-Indic digits', '5 years', '٥ سنوات', 'Western digits'],
  ])('reports %s', (_case, en, ar, message) => {
    const problems = check({ 'common.x': en }, { 'common.x': ar });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^common\.x/);
    expect(problems[0]).toContain(message);
  });

  it('reports a key that is both plain and plural', () => {
    const problem = (language: string) =>
      `common.days: is both a plain text and a plural in ${language}`;
    expect(check({ ...english, 'common.days': 'Days' }, arabic)).toEqual([problem('English')]);
    const plainFirst = check(english, { 'common.days': 'أيام', ...arabic });
    expect(plainFirst.filter((text) => text === problem('Arabic'))).toHaveLength(1);
  });

  it('reports a plural form without its count', () => {
    const problems = check(english, { ...arabic, 'common.days_many': 'أيام' });
    expect(problems).toEqual([expect.stringMatching(/^common\.days \(ar\.many\): .*{{count}}/)]);
  });

  it('reports bad key names and keys in the wrong file', () => {
    expect(check({ 'common.Bad Key': 'x' }, { 'common.Bad Key': 'س' })).toHaveLength(1);
    expect(check({ 'nav.home': 'Home' }, { 'nav.home': 'الرئيسية' })).toEqual([
      'nav.home: is in en/common.ts but belongs to another file',
      'nav.home: is in ar/common.ts but belongs to another file',
    ]);
  });
});
