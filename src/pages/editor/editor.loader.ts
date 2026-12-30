import type { LoaderFunctionArgs, RouterContextProvider } from 'react-router';
import { getGetArticleQueryOptions } from '~shared/api/generated/fetch/articles/articles';
import { clearSessionOnUnauthorized } from '~shared/api/handleApiError';
import { queryClient } from '~shared/api/queryClient';
import { userContext } from '~shared/lib/react-router/userContext';

export async function editorPageLoader({ request, params, context }: LoaderFunctionArgs<RouterContextProvider>) {
  if (!params?.slug) {
    throw new Response('Article not found', { status: 404 });
  }

  const { slug } = params;
  const userData = context.get(userContext);

  const articlePromise = queryClient
    .fetchQuery(getGetArticleQueryOptions(slug, { request: { signal: request.signal } }))
    .then((response) => {
      const currentUsername = userData?.user?.username;
      if (currentUsername && response.data.article.author.username !== currentUsername) {
        throw new Error('You are not authorized to edit this article.');
      }

      return response.data;
    })
    .catch(clearSessionOnUnauthorized);

  articlePromise.catch(() => undefined);

  return { articlePromise };
}

export type EditorPageLoaderData = Awaited<ReturnType<typeof editorPageLoader>>;
