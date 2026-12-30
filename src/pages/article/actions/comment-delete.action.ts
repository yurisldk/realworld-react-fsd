import type { ActionFunctionArgs, RouterContextProvider } from 'react-router';
import { deleteArticleComment } from '~shared/api/generated/fetch/comments/comments';
import { handleInlineActionError } from '~shared/api/handleApiError';

export async function commentDeleteAction({ request, params }: ActionFunctionArgs<RouterContextProvider>) {
  if (!params?.slug) {
    throw new Response('Article not found', { status: 404 });
  }

  if (!params.id) {
    throw new Response('Comment id is required', { status: 400 });
  }

  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 0) {
    throw new Response('Invalid comment id', { status: 400 });
  }

  const { slug } = params;

  try {
    await deleteArticleComment(slug, id, { signal: request.signal });
    return { ok: true as const };
  } catch (error) {
    return handleInlineActionError(error);
  }
}

export type CommentDeleteActionData = typeof commentDeleteAction;
