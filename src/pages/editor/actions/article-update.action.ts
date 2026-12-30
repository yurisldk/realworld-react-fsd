import { redirect } from 'react-router';
import type { ActionFunctionArgs, RouterContextProvider } from 'react-router';
import { updateArticle } from '~shared/api/generated/fetch/articles/articles';
import { UpdateArticleBody } from '~shared/api/generated/schemas/updateArticleBody.zod';
import { handleApiError } from '~shared/api/handleApiError';
import { validateSchema } from '~shared/api/validateSchema';

function parseTags(value: FormDataEntryValue | null) {
  if (!value) {
    return [];
  }

  return Array.from(
    new Set(
      String(value)
        .split(/[\s,]+/)
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  );
}

export async function articleUpdateAction({ request, params }: ActionFunctionArgs<RouterContextProvider>) {
  if (!params?.slug) {
    throw new Response('Article not found', { status: 404 });
  }

  const { slug } = params;
  const formData = await request.formData();
  const fields = Object.fromEntries(formData);
  const title = typeof fields.title === 'string' ? fields.title.trim() : '';
  const description = typeof fields.description === 'string' ? fields.description.trim() : '';
  const body = typeof fields.body === 'string' ? fields.body.trim() : '';

  if (!title || !description || !body) {
    return {
      ok: false as const,
      errors: {
        ...(!title ? { title: ["can't be blank"] } : {}),
        ...(!description ? { description: ["can't be blank"] } : {}),
        ...(!body ? { body: ["can't be blank"] } : {}),
      },
    };
  }

  const validation = validateSchema(UpdateArticleBody, {
    article: { title, description, body, tagList: parseTags(fields.tagList) },
  });

  if (!validation.ok) {
    return validation;
  }

  try {
    const apiResult = await updateArticle(slug, validation.data, { signal: request.signal });

    return redirect(`/article/${apiResult.data.article.slug}`);
  } catch (error) {
    return handleApiError(error);
  }
}

export type ArticleUpdateActionData = typeof articleUpdateAction;
