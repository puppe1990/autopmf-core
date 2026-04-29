import { describe, expect, it } from 'vitest';

import { parseFeedbackFeed } from '../../../src/core/feedback/parse-feedback-feed.js';

describe('parseFeedbackFeed', () => {
  it('normalizes valid NDJSON entries and computes a summary', () => {
    const rawFeed = [
      '{"timestamp":"2026-01-01T00:00:00.000Z","grade":8,"comments":"good","suggestion":"faster"}',
      '{"timestamp":"2026-01-02T00:00:00.000Z","grade":"10","comments":"great"}',
      '{"timestamp":"2026-01-03T00:00:00.000Z","grade":11,"comments":"bad data"}',
      '{"timestamp":"2026-01-04T00:00:00.000Z","comments":"missing grade"}',
      'not-json',
      '',
    ].join('\n');

    const result = parseFeedbackFeed(rawFeed);

    expect(result.validEntries).toEqual([
      {
        timestamp: '2026-01-01T00:00:00.000Z',
        grade: 8,
        comments: 'good',
        suggestion: 'faster',
      },
      {
        timestamp: '2026-01-02T00:00:00.000Z',
        grade: 10,
        comments: 'great',
        suggestion: '',
      },
    ]);
    expect(result.skippedCount).toBe(3);
    expect(result.totalEntries).toBe(5);
    expect(result.averageNps).toBe(9);
    expect(result.timestamps).toEqual([
      '2026-01-01T00:00:00.000Z',
      '2026-01-02T00:00:00.000Z',
    ]);
  });

  it('returns an empty summary for an empty feed', () => {
    const result = parseFeedbackFeed('');

    expect(result.validEntries).toEqual([]);
    expect(result.skippedCount).toBe(0);
    expect(result.totalEntries).toBe(0);
    expect(result.averageNps).toBe(0);
    expect(result.timestamps).toEqual([]);
  });
});
