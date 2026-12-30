import type { ActionFunctionArgs, RouterContextProvider } from 'react-router';
import { createArticleComment } from '~shared/api/generated/fetch/comments/comments';
import { CreateArticleCommentBody } from '~shared/api/generated/schemas/createArticleCommentBody.zod';
import { handleInlineActionError } from '~shared/api/handleApiError';
import { validateSchema } from '~shared/api/validateSchema';

function createResetKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function commentCreateAction({ request, params }: ActionFunctionArgs<RouterContextProvider>) {
  if (!params?.slug) {
    throw new Response('Article not found', { status: 404 });
  }

  const { slug } = params;
  const formData = await request.formData();
  const fields = Object.fromEntries(formData);
  const body = typeof fields.body === 'string' ? fields.body.trim() : '';

  if (!body) {
    return {
      ok: false as const,
      errors: { body: ["can't be blank"] },
    };
  }

  const validation = validateSchema(CreateArticleCommentBody, { comment: { body } });

  if (!validation.ok) {
    return validation;
  }

  try {
    await createArticleComment(slug, validation.data, { signal: request.signal });
    return { ok: true as const, resetKey: createResetKey() };
  } catch (error) {
    return handleInlineActionError(error);
  }
}

export type CommentCreateActionData = typeof commentCreateAction;
