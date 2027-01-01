import { describe, expect, it } from 'vitest';
import {
  getProfileArticlesPath,
  getProfileFavoritedPath,
  getProfileNavigation,
  getProfileTab,
  parseProfilePagination,
  toProfileArticlesQueryParams,
  toProfileSearch,
} from './profile.state';

describe('profile.state', () => {
  it('parses pagination with defaults and rejects out-of-range values', () => {
    expect(parseProfilePagination(new URLSearchParams())).toEqual({ limit: 10, offset: 0 });
    expect(parseProfilePagination(new URLSearchParams('limit=0&offset=-5'))).toEqual({ limit: 10, offset: 0 });
    expect(parseProfilePagination(new URLSearchParams('limit=20&offset=10'))).toEqual({ limit: 20, offset: 10 });
  });

  it('omits default limit and offset from profile search string', () => {
    expect(toProfileSearch({ limit: 10, offset: 0 })).toBe('');
    expect(toProfileSearch({ limit: 10, offset: 20 })).toBe('?offset=20');
    expect(toProfileSearch({ limit: 20, offset: 0 })).toBe('?limit=20');
    expect(toProfileSearch({ limit: 20, offset: 10 })).toBe('?limit=20&offset=10');
  });

  it('resolves tab from pathname and builds clean article and favorites paths', () => {
    expect(getProfileTab('/profile/alice')).toBe('author');
    expect(getProfileTab('/profile/alice/favorites')).toBe('favorites');
    expect(getProfileTab('/profile/alice/favorites/')).toBe('favorites');

    expect(getProfileArticlesPath('alice', { limit: 10, offset: 30 })).toBe('/profile/alice');
    expect(getProfileFavoritedPath('alice', { limit: 10, offset: 30 })).toBe('/profile/alice/favorites');
    expect(getProfileFavoritedPath('alice', { limit: 20, offset: 30 })).toBe('/profile/alice/favorites?limit=20');
  });

  it('resolves active tab flags and API query params constrained to profile username', () => {
    expect(getProfileNavigation('author')).toEqual({
      isAuthorFeedActive: true,
      isFavoritedFeedActive: false,
    });
    expect(getProfileNavigation('favorites')).toEqual({
      isAuthorFeedActive: false,
      isFavoritedFeedActive: true,
    });

    expect(toProfileArticlesQueryParams('alice', 'author', { limit: 10, offset: 0 })).toEqual({
      limit: 10,
      offset: 0,
      author: 'alice',
    });
    expect(toProfileArticlesQueryParams('alice', 'favorites', { limit: 10, offset: 10 })).toEqual({
      limit: 10,
      offset: 10,
      favorited: 'alice',
    });
  });
});
