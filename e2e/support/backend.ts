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

export async function seedDb(request: APIRequestContext) {
  const response = await request.post(`${E2E_API_URL}/test-utils/seed-db`, {
    headers: { Authorization: `Bearer ${TEST_UTILS_TOKEN}` },
  });
  if (!response.ok()) {
    throw new Error(`seed-db failed (${response.status()}): ${await response.text()}`);
  }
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
