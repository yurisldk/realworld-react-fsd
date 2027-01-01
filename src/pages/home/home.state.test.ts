import { describe, expect, it } from 'vitest';
import {
  getGlobalFeedLink,
  getHomeNavigation,
  getPersonalFeedLink,
  getTagFeedLink,
  parseHomeSearchParams,
  toHomeSearch,
} from './home.state';

describe('home.state', () => {
  describe('parseHomeSearchParams', () => {
    it('falls back to default pagination when params are missing or out of range', () => {
      const searchParams = new URLSearchParams('limit=0&offset=-5');

      const result = parseHomeSearchParams(searchParams);

      expect(result).toEqual({ limit: 10, offset: 0 });
    });

    it('falls back to default limit when limit exceeds maximum', () => {
      const searchParams = new URLSearchParams('limit=101&offset=20');

      const result = parseHomeSearchParams(searchParams);

      expect(result).toEqual({ limit: 10, offset: 20 });
    });

    it('prefers tag filter over personal feed when both are present', () => {
      const searchParams = new URLSearchParams('limit=20&offset=10&feed=personal&tag=react');

      const result = parseHomeSearchParams(searchParams);

      expect(result).toEqual({ limit: 20, offset: 10, tag: 'react' });
    });

    it('parses personal feed when no tag is set and ignores unknown feed values', () => {
      expect(parseHomeSearchParams(new URLSearchParams('feed=personal'))).toEqual({
        limit: 10,
        offset: 0,
        feed: 'personal',
      });
      expect(parseHomeSearchParams(new URLSearchParams('feed=unknown'))).toEqual({
        limit: 10,
        offset: 0,
      });
    });

    it.each(['', '   '])('ignores blank tag value %j', (rawTag) => {
      const searchParams = new URLSearchParams({ tag: rawTag });

      const result = parseHomeSearchParams(searchParams);

      expect(result).toEqual({ limit: 10, offset: 0 });
    });
  });

  describe('toHomeSearch and navigation links', () => {
    it('omits default limit and offset while serializing non-default pagination and active filters', () => {
      expect(toHomeSearch({ limit: 10, offset: 0 })).toBe('');
      expect(toHomeSearch({ limit: 10, offset: 20 })).toBe('?offset=20');
      expect(toHomeSearch({ limit: 20, offset: 0 })).toBe('?limit=20');
      expect(toHomeSearch({ limit: 10, offset: 0, feed: 'personal' })).toBe('?feed=personal');
      expect(toHomeSearch({ limit: 10, offset: 0, tag: 'react' })).toBe('?tag=react');
    });

    it('resets offset to 0 when switching feeds or selecting a tag', () => {
      const defaultLimit = { limit: 10, offset: 40, tag: 'old' };
      const customLimit = { limit: 20, offset: 40, tag: 'old' };

      expect(getGlobalFeedLink(defaultLimit)).toBe('');
      expect(getPersonalFeedLink(defaultLimit)).toBe('?feed=personal');
      expect(getTagFeedLink(defaultLimit, 'ts')).toBe('?tag=ts');

      expect(getGlobalFeedLink(customLimit)).toBe('?limit=20');
      expect(getPersonalFeedLink(customLimit)).toBe('?limit=20&feed=personal');
      expect(getTagFeedLink({ limit: 20, offset: 40, feed: 'personal' }, 'ts')).toBe('?limit=20&tag=ts');
    });

    it('computes mutually exclusive active navigation flags', () => {
      expect(getHomeNavigation({ limit: 10, offset: 0 })).toEqual({
        isTagActive: false,
        isPersonalActive: false,
        isGlobalActive: true,
        tag: null,
      });
      expect(getHomeNavigation({ limit: 10, offset: 0, feed: 'personal' })).toEqual({
        isTagActive: false,
        isPersonalActive: true,
        isGlobalActive: false,
        tag: null,
      });
      expect(getHomeNavigation({ limit: 10, offset: 0, feed: 'personal', tag: 'react' })).toEqual({
        isTagActive: true,
        isPersonalActive: false,
        isGlobalActive: false,
        tag: 'react',
      });
    });
  });
});
