import { replace } from 'react-router';
import type { LoaderFunctionArgs } from 'react-router';
import {
  getGetArticlesFeedQueryOptions,
  getGetArticlesQueryOptions,
} from '~shared/api/generated/fetch/articles/articles';
import { getGetTagsQueryOptions } from '~shared/api/generated/fetch/tags/tags';
import { clearSessionOnUnauthorized } from '~shared/api/handleApiError';
import { queryClient } from '~shared/api/queryClient';
import { userContext } from '~shared/lib/react-router/userContext';
import { getHomeNavigation, parseHomeSearchParams, toHomeSearch } from './home.state';

export async function homePageLoader({ request, context }: LoaderFunctionArgs) {
  const { pathname, searchParams, hash } = new URL(request.url);
  const parsedSearchParams = parseHomeSearchParams(searchParams);

  const userData = context.get(userContext);

  const normalizedSearchParams =
    !userData && parsedSearchParams.feed === 'personal'
      ? { ...parsedSearchParams, feed: undefined }
      : parsedSearchParams;

  const nextSearch = toHomeSearch(normalizedSearchParams);
  const currentSearch = searchParams.toString() ? `?${searchParams.toString()}` : '';
  if (currentSearch !== nextSearch) {
    throw replace(`${pathname}${nextSearch}${hash}`);
  }

  const navigation = getHomeNavigation(normalizedSearchParams);

  const tagsPromise = queryClient
    .query(getGetTagsQueryOptions({ request: { signal: request.signal } }))
    .then((response) => response.data)
    .catch(clearSessionOnUnauthorized);

  let articlesPromise;
  if (normalizedSearchParams.feed === 'personal') {
    articlesPromise = queryClient
      .query(
        getGetArticlesFeedQueryOptions(
          { limit: normalizedSearchParams.limit, offset: normalizedSearchParams.offset },
          { request: { signal: request.signal } },
        ),
      )
      .then((response) => response.data)
      .catch(clearSessionOnUnauthorized);
  } else {
    articlesPromise = queryClient
      .query(getGetArticlesQueryOptions(normalizedSearchParams, { request: { signal: request.signal } }))
      .then((response) => response.data)
      .catch(clearSessionOnUnauthorized);
  }

  tagsPromise.catch(() => undefined);
  articlesPromise.catch(() => undefined);

  return { articlesPromise, tagsPromise, userData, searchParams: normalizedSearchParams, navigation };
}

export type HomePageLoaderData = Awaited<ReturnType<typeof homePageLoader>>;
