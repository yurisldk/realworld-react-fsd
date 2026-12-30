import type { APIRequestContext, Page } from '@playwright/test';

export const E2E_API_URL = (process.env.E2E_API_URL ?? 'http://localhost:30400/api').replace(/\/+$/, '');
const TEST_UTILS_TOKEN = process.env.TEST_UTILS_TOKEN ?? 'foo.bar.baz';

export async function resetDb(request: APIRequestContext) {
  const response = await request.post(`${E2E_API_URL}/test-utils/reset-db`, {
    headers: { Authorization: `Bearer ${TEST_UTILS_TOKEN}` },
  });
  if (!response.ok()) {
    throw new Error(`reset-db failed (${response.status()}): ${await response.text()}`);
  }
}

export async function registerUserApi(
  request: APIRequestContext,
  user: { username: string; email: string; password: string; bio?: string; image?: string },
) {
  const response = await request.post(`${E2E_API_URL}/users`, {
    data: { user },
  });
  if (!response.ok()) {
    throw new Error(`registerUserApi failed (${response.status()}): ${await response.text()}`);
  }
  const body = (await response.json()) as {
    user: { username: string; email: string; token: string; bio: string | null; image: string | null };
  };
  return body.user;
}

export async function createArticleApi(
  request: APIRequestContext,
  token: string,
  article: { title: string; description: string; body: string; tagList?: string[] },
) {
  const response = await request.post(`${E2E_API_URL}/articles`, {
    headers: { Authorization: `Token ${token}` },
    data: { article },
  });
  if (!response.ok()) {
    throw new Error(`createArticleApi failed (${response.status()}): ${await response.text()}`);
  }
  const body = (await response.json()) as {
    article: { slug: string; title: string; description: string; body: string; tagList: string[] };
  };
  return body.article;
}

export function trackRuntimeErrors(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];

  page.on('pageerror', (error) => {
    pageErrors.push(error.message);
  });

  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });

  return { pageErrors, consoleErrors };
}
