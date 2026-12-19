import type { CmsActivityEvent } from '@mini/contracts';
import { describe, expect, it } from 'vitest';
import {
  activityAuthor,
  activityAuthorKey,
  activityFilterOptions,
  activityNote,
  activityTarget,
  formatActivityTime,
} from './model';

describe('Activity presentation', () => {
  it('formats timestamps using the local calendar and 24-hour time', () => {
    const now = new Date(2026, 11, 19, 9, 0).getTime();
    expect(formatActivityTime(new Date(2026, 11, 19, 8, 32).getTime(), now)).toBe('Today, 08:32');
    expect(formatActivityTime(new Date(2026, 11, 18, 17, 3).getTime(), now)).toBe(
      'Yesterday, 17:03',
    );
    expect(formatActivityTime(new Date(2026, 11, 14, 9, 20).getTime(), now)).toBe('14 Dec, 09:20');
    expect(formatActivityTime(new Date(2025, 11, 14, 9, 20).getTime(), now)).toBe(
      '14 Dec 2025, 09:20',
    );
  });

  it('preserves readable fallbacks for legacy API events and missing release notes', () => {
    const legacy: CmsActivityEvent = {
      id: '1',
      type: 'published',
      pageSlug: 'home',
      at: 1,
      actor: null,
      summary: 'Updated the market summary',
    };
    expect(activityAuthor(legacy)).toBe('Unknown author');
    expect(activityTarget(legacy)).toBe('home');
    expect(activityTarget({ ...legacy, id: 'home:published:3' })).toBe('home · v3');
    expect(activityTarget({ ...legacy, id: 'home:draft:1766059200000', type: 'draft_saved' })).toBe(
      'home',
    );
    expect(activityNote(legacy)).toBe('Updated the market summary');
    expect(activityNote({ ...legacy, releaseNote: null })).toBe('—');
    expect(activityTarget({ ...legacy, pageTitle: 'Home', version: 6 })).toBe('Home · v6');
  });

  it('keeps users with identical display names separate', () => {
    const event: CmsActivityEvent = {
      id: '1',
      type: 'published',
      pageSlug: 'home',
      at: 1,
      actor: 'maya@example.test',
      actorName: 'Maya',
      summary: 'Update',
    };
    expect(
      activityFilterOptions(
        [event, { ...event, id: '2', actor: 'other@example.test' }],
        activityAuthorKey,
        activityAuthor,
      ),
    ).toEqual([
      { label: 'Maya (maya@example.test)', value: 'maya@example.test' },
      { label: 'Maya (other@example.test)', value: 'other@example.test' },
    ]);
  });
});
