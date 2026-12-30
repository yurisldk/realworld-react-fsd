import { describe, expect, it } from '@jest/globals';
import { formatDate } from './date';

describe('formatDate', () => {
  it('formats a valid ISO timestamp in UTC', () => {
    expect(formatDate('2026-05-25T23:30:00.000Z')).toBe('May 25, 2026');
  });

  it.each([undefined, '', 'not-a-date'])('returns the default fallback for %j', (value) => {
    expect(formatDate(value)).toBe('Unknown date');
  });

  it('uses a custom fallback when provided', () => {
    expect(formatDate('invalid', 'N/A')).toBe('N/A');
  });
});
