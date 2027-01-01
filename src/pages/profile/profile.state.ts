import * as zod from 'zod/mini';
import type { GetArticlesParams } from '~shared/api/generated/schemas/getArticlesParams.zod';

const DEFAULT_LIMIT = 10;
const DEFAULT_OFFSET = 0;
const MAX_LIMIT = 100;

const OffsetSchema = zod.coerce.number().check(zod.int(), zod.nonnegative(), zod.lte(Number.MAX_SAFE_INTEGER));
const LimitSchema = zod.coerce.number().check(zod.int(), zod.gte(1), zod.lte(MAX_LIMIT));

const PaginationSchema = zod.object({
  limit: zod.catch(LimitSchema, DEFAULT_LIMIT),
  offset: zod.catch(OffsetSchema, DEFAULT_OFFSET),
});

export type ProfileTab = 'author' | 'favorites';

export type ProfilePagination = {
  limit: number;
  offset: number;
};

export function parseProfilePagination(searchParams: URLSearchParams): ProfilePagination {
  return PaginationSchema.parse({
    limit: searchParams.get('limit'),
    offset: searchParams.get('offset'),
  });
}

export function getProfileTab(pathname: string): ProfileTab {
  return pathname.replace(/\/+$/, '').endsWith('/favorites') ? 'favorites' : 'author';
}

export function toProfileSearch(pagination: ProfilePagination) {
  const nextSearchParams = new URLSearchParams();

  if (pagination.limit !== DEFAULT_LIMIT) {
    nextSearchParams.set('limit', String(pagination.limit));
  }

  if (pagination.offset !== DEFAULT_OFFSET) {
    nextSearchParams.set('offset', String(pagination.offset));
  }

  const nextSearch = nextSearchParams.toString();
  return nextSearch ? `?${nextSearch}` : '';
}

export function toProfileArticlesQueryParams(
  username: string,
  tab: ProfileTab,
  pagination: ProfilePagination,
): GetArticlesParams {
  if (tab === 'favorites') {
    return { ...pagination, favorited: username };
  }

  return { ...pagination, author: username };
}

type ProfileNavigation = {
  isAuthorFeedActive: boolean;
  isFavoritedFeedActive: boolean;
};

export function getProfileNavigation(tab: ProfileTab): ProfileNavigation {
  return {
    isAuthorFeedActive: tab === 'author',
    isFavoritedFeedActive: tab === 'favorites',
  };
}

export function getProfileArticlesPath(username: string, pagination: ProfilePagination) {
  const search = toProfileSearch({ ...pagination, offset: 0 });
  return `/profile/${encodeURIComponent(username)}${search}`;
}

export function getProfileFavoritedPath(username: string, pagination: ProfilePagination) {
  const search = toProfileSearch({ ...pagination, offset: 0 });
  return `/profile/${encodeURIComponent(username)}/favorites${search}`;
}
