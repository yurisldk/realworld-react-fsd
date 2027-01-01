import { redirect } from 'react-router';
import type { ActionFunctionArgs } from 'react-router';
import { createArticle } from '~shared/api/generated/fetch/articles/articles';
import { CreateArticleBody } from '~shared/api/generated/schemas/createArticleBody.zod';
import { handleApiError } from '~shared/api/handleApiError';
import { validateSchema } from '~shared/api/validateSchema';

function parseTags(formData: FormData) {
  const pillTags = formData
    .getAll('tagList')
    .filter((entry): entry is string => typeof entry === 'string')
    .map((tag) => tag.trim())
    .filter(Boolean);

  const rawPendingTag = formData.get('tagInput');
  const pendingTag = typeof rawPendingTag === 'string' ? rawPendingTag.trim() : '';

  const tags = Array.from(new Set(pendingTag ? [...pillTags, pendingTag] : pillTags));

  return tags.length > 0 ? tags : undefined;
}

export async function articleCreateAction({ request }: ActionFunctionArgs) {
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

  const validation = validateSchema(CreateArticleBody, {
    article: { title, description, body, tagList: parseTags(formData) },
  });

  if (!validation.ok) {
    return validation;
  }

  try {
    const apiResult = await createArticle(validation.data, { signal: request.signal });

    return redirect(`/article/${apiResult.data.article.slug}`);
  } catch (error) {
    return handleApiError(error);
  }
}

export type ArticleCreateActionData = typeof articleCreateAction;
