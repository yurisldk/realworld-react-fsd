import { describe, expect, it } from '@jest/globals';
import {
  getProfileArticlesLink,
  getProfileFavoritedLink,
  getProfileNavigation,
  parseProfileSearchParams,
  toProfileSearch,
} from './profile.state';

describe('profile.state', () => {
  it('defaults to the profile username as author with default pagination', () => {
    const result = parseProfileSearchParams(new URLSearchParams(), 'alice');

    expect(result).toEqual({ limit: 10, offset: 0, author: 'alice' });
  });

  it('prefers favorited filter over author filter when both are provided', () => {
    const searchParams = new URLSearchParams('limit=5&offset=10&author=alice&favorited=alice');

    const result = parseProfileSearchParams(searchParams, 'alice');

    expect(result).toEqual({ limit: 5, offset: 10, favorited: 'alice' });
  });

  it('resets offset to 0 when switching between author and favorited tabs', () => {
    const current = { limit: 10, offset: 30, author: 'alice' };

    expect(getProfileFavoritedLink(current, 'alice')).toBe('?limit=10&offset=0&favorited=alice');
    expect(getProfileArticlesLink({ limit: 10, offset: 30, favorited: 'alice' }, 'alice')).toBe(
      '?limit=10&offset=0&author=alice',
    );
  });

  it('serializes and resolves active tab navigation flags', () => {
    const favoritedParams = { limit: 10, offset: 0, favorited: 'alice' };

    expect(toProfileSearch(favoritedParams)).toBe('?limit=10&offset=0&favorited=alice');
    expect(getProfileNavigation(favoritedParams)).toEqual({
      isAuthorFeedActive: false,
      isFavoritedFeedActive: true,
    });
  });

  it('constrains author and favorited filters to the profile username', () => {
    expect(parseProfileSearchParams(new URLSearchParams('author=bob'), 'alice')).toEqual({
      limit: 10,
      offset: 0,
      author: 'alice',
    });
    expect(parseProfileSearchParams(new URLSearchParams('favorited=bob'), 'alice')).toEqual({
      limit: 10,
      offset: 0,
      favorited: 'alice',
    });
  });
});
