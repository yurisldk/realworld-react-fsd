import { replace } from 'react-router';
import type { LoaderFunctionArgs } from 'react-router';
import { getGetArticlesQueryOptions } from '~shared/api/generated/fetch/articles/articles';
import { getGetProfileByUsernameQueryOptions } from '~shared/api/generated/fetch/profile/profile';
import { clearSessionOnUnauthorized } from '~shared/api/handleApiError';
import { queryClient } from '~shared/api/queryClient';
import { userContext } from '~shared/lib/react-router/userContext';
import {
  getProfileNavigation,
  getProfileTab,
  parseProfilePagination,
  toProfileArticlesQueryParams,
  toProfileSearch,
} from './profile.state';

export async function profilePageLoader({ request, params, context }: LoaderFunctionArgs) {
  if (!params.username) {
    throw new Response('Profile not found', { status: 404 });
  }

  const { pathname, searchParams, hash } = new URL(request.url);
  const pagination = parseProfilePagination(searchParams);
  const nextSearch = toProfileSearch(pagination);
  const tab = getProfileTab(pathname);

  if (tab === 'author' && searchParams.has('favorited')) {
    throw replace(`/profile/${encodeURIComponent(params.username)}/favorites${nextSearch}${hash}`);
  }

  const currentSearch = searchParams.toString() ? `?${searchParams.toString()}` : '';
  if (currentSearch !== nextSearch) {
    throw replace(`${pathname}${nextSearch}${hash}`);
  }

  const userData = context.get(userContext);
  const navigation = getProfileNavigation(tab);
  const articlesQueryParams = toProfileArticlesQueryParams(params.username, tab, pagination);

  const profilePromise = queryClient
    .query(getGetProfileByUsernameQueryOptions(params.username, { request: { signal: request.signal } }))
    .then((response) => response.data)
    .catch(clearSessionOnUnauthorized);

  const articlesPromise = queryClient
    .query(getGetArticlesQueryOptions(articlesQueryParams, { request: { signal: request.signal } }))
    .then((response) => response.data)
    .catch(clearSessionOnUnauthorized);

  profilePromise.catch(() => undefined);
  articlesPromise.catch(() => undefined);

  return {
    profilePromise,
    articlesPromise,
    userData,
    pagination,
    navigation,
  };
}

export type ProfilePageLoaderData = Awaited<ReturnType<typeof profilePageLoader>>;
