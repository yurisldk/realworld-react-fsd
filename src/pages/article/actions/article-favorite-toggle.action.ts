import type { ActionFunctionArgs, RouterContextProvider } from 'react-router';
import { createArticleFavorite, deleteArticleFavorite } from '~shared/api/generated/fetch/favorites/favorites';
import { handleInlineActionError } from '~shared/api/handleApiError';

export async function articleFavoriteToggleAction({ request, params }: ActionFunctionArgs<RouterContextProvider>) {
  if (!params?.slug) {
    throw new Response('Article not found', { status: 404 });
  }

  const { slug } = params;
  const formData = await request.formData();
  const operation = formData.get('operation');

  try {
    if (operation === 'unfavorite') {
      await deleteArticleFavorite(slug, { signal: request.signal });
      return { ok: true as const };
    }

    if (operation === 'favorite') {
      await createArticleFavorite(slug, { signal: request.signal });
      return { ok: true as const };
    }

    return new Response('Invalid operation', { status: 400 });
  } catch (error) {
    return handleInlineActionError(error);
  }
}

export type ArticleFavoriteToggleActionData = typeof articleFavoriteToggleAction;
