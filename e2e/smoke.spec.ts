import { expect, test } from '@playwright/test';
import { createArticleApi, registerUserApi, resetDb, trackRuntimeErrors } from './support/backend';

test.describe('RealWorld E2E Smoke Suite', () => {
  test('1. deep-link SPA reload, markdown XSS safety, default avatar, and 404 routing', async ({ page, request }) => {
    await resetDb(request);
    const { pageErrors, consoleErrors } = trackRuntimeErrors(page);

    const author = await registerUserApi(request, {
      username: 'e2e_deep_author',
      email: 'e2e_deep_author@example.com',
      password: 'password123',
    });
    const targetArticle = await createArticleApi(request, author.token, {
      title: 'Deep Link Article',
      description: 'Testing direct navigation and reloads',
      body: '## Markdown Heading\n\nSafe **bold** text <script>window.__xssFired = true</script>',
      tagList: ['routing'],
    });

    await page.goto(`/article/${targetArticle.slug}`);
    await expect(page.getByRole('heading', { name: targetArticle.title })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Markdown Heading' })).toBeVisible();
    await expect(page.locator('.article-content strong')).toHaveText('bold');
    const xssFired = await page.evaluate(() => Boolean((window as unknown as { __xssFired?: boolean }).__xssFired));
    expect(xssFired).toBe(false);
    await expect(page.getByRole('img', { name: author.username }).first()).toHaveAttribute(
      'src',
      '/default-avatar.svg',
    );
    await page.reload();
    await expect(page.getByRole('heading', { name: targetArticle.title })).toBeVisible();

    await page.goto(`/profile/${author.username}`);
    await expect(page.getByRole('heading', { name: author.username })).toBeVisible();
    await expect(page.getByRole('img', { name: author.username }).first()).toHaveAttribute(
      'src',
      '/default-avatar.svg',
    );
    await page.reload();
    await expect(page.getByRole('heading', { name: author.username })).toBeVisible();

    await page.goto('/nonexistent-route');
    await expect(page).toHaveURL(/\/404$/);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();

    await page.getByRole('link', { name: 'Go back home' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'conduit' })).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('2. auth lifecycle, settings redirect to profile, reload persistence, and logout to home', async ({
    page,
    request,
  }) => {
    await resetDb(request);
    const { pageErrors } = trackRuntimeErrors(page);

    await page.goto('/register');
    await page.getByPlaceholder('Username').fill('e2e_alice');
    await page.getByPlaceholder('Email').fill('e2e_alice@example.com');
    await page.getByPlaceholder('Password').fill('secret123');
    await page.getByRole('button', { name: 'Sign up' }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('link', { name: /e2e_alice/i })).toBeVisible();

    await page.getByRole('link', { name: /Settings/i }).click();
    await expect(page).toHaveURL(/\/settings$/);

    const bioInput = page.getByPlaceholder('Short bio about you');
    await bioInput.fill('E2E bio without password');
    const updateResponsePromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/user') && res.request().method() === 'PUT',
    );
    await page.getByRole('button', { name: 'Update Settings' }).click();
    const updateResponse = await updateResponsePromise;
    expect(updateResponse.status()).toBe(200);

    await expect(page).toHaveURL(/\/profile\/e2e_alice$/);
    await expect(page.getByText('E2E bio without password')).toBeVisible();

    await page.reload();
    await expect(page.getByText('E2E bio without password')).toBeVisible();

    await page.getByRole('link', { name: 'Settings', exact: true }).click();
    await page.getByRole('button', { name: 'Or click here to logout.' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();

    await page.getByRole('link', { name: 'Sign in' }).click();
    await page.getByPlaceholder('Email').fill('e2e_alice@example.com');
    await page.getByPlaceholder('Password').fill('wrong-password');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText('credentials invalid')).toBeVisible();

    await page.getByPlaceholder('Password').fill('secret123');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('link', { name: /e2e_alice/i })).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('3. article CRUD lifecycle with tag pills including clearing tags on edit', async ({ page, request }) => {
    await resetDb(request);
    const { pageErrors, consoleErrors } = trackRuntimeErrors(page);

    await page.goto('/register');
    await page.getByPlaceholder('Username').fill('e2e_author');
    await page.getByPlaceholder('Email').fill('e2e_author@example.com');
    await page.getByPlaceholder('Password').fill('secret123');
    await page.getByRole('button', { name: 'Sign up' }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole('link', { name: /New Article/i }).click();
    await page.getByPlaceholder('Article Title').fill('Playwright Smoke Article');
    await page.getByPlaceholder("What's this article about?").fill('Testing full CRUD');
    await page.getByPlaceholder('Write your article (in markdown)').fill('Article content body.');
    const tagInput = page.getByPlaceholder('Enter tags');
    await tagInput.fill('playwright');
    await tagInput.press('Enter');
    await tagInput.fill('smoke');
    await tagInput.press('Enter');
    await expect(page.getByRole('button', { name: 'Remove tag playwright' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Remove tag smoke' })).toBeVisible();
    await page.getByRole('button', { name: 'Publish Article' }).click();

    await expect(page).toHaveURL(/\/article\/playwright-smoke-article-/i);
    await expect(page.getByRole('heading', { name: 'Playwright Smoke Article' })).toBeVisible();
    await expect(page.getByText('playwright', { exact: true })).toBeVisible();
    await expect(page.getByText('smoke', { exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Playwright Smoke Article' })).toBeVisible();

    await page
      .getByRole('link', { name: /Edit Article/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/editor\/playwright-smoke-article-/i);

    await page.getByPlaceholder('Article Title').fill('Updated Smoke Article');
    await page.getByRole('button', { name: 'Remove tag playwright' }).click();
    await page.getByRole('button', { name: 'Remove tag smoke' }).click();
    await page.getByRole('button', { name: 'Publish Article' }).click();

    await expect(page).toHaveURL(/\/article\/updated-smoke-article-/i);
    await expect(page.getByRole('heading', { name: 'Updated Smoke Article' })).toBeVisible();
    await expect(page.getByText('playwright', { exact: true })).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Updated Smoke Article' })).toBeVisible();
    await expect(page.getByText('playwright', { exact: true })).toHaveCount(0);

    await page
      .getByRole('button', { name: /Delete Article/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText('No articles are here... yet.')).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('4. follow author, Your Feed, favorite article, and /profile/:username/favorites persistence', async ({
    page,
    request,
  }) => {
    await resetDb(request);
    const { pageErrors, consoleErrors } = trackRuntimeErrors(page);

    const author = await registerUserApi(request, {
      username: 'e2e_feed_author',
      email: 'e2e_feed_author@example.com',
      password: 'password123',
    });
    const article = await createArticleApi(request, author.token, {
      title: 'Followed Author Article',
      description: 'Appears in personal feed',
      body: 'Personal feed article body.',
      tagList: ['feed'],
    });

    await page.goto('/register');
    await page.getByPlaceholder('Username').fill('e2e_reader');
    await page.getByPlaceholder('Email').fill('e2e_reader@example.com');
    await page.getByPlaceholder('Password').fill('secret123');
    await page.getByRole('button', { name: 'Sign up' }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.goto(`/profile/${author.username}`);
    await page.getByRole('button', { name: 'Follow user' }).click();
    await expect(page.getByRole('button', { name: 'Unfollow user' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('button', { name: 'Unfollow user' })).toBeVisible();

    await page.getByRole('link', { name: 'Home' }).click();
    await page.getByRole('link', { name: 'Your Feed' }).click();
    const firstPreview = page.locator('[data-test="article-preview"]').first();
    await expect(firstPreview).toBeVisible();
    await expect(firstPreview.getByRole('heading', { name: article.title })).toBeVisible();

    await firstPreview.getByRole('button', { name: 'Favorite article' }).click();
    await expect(firstPreview.getByRole('button', { name: 'Unfavorite article' })).toBeVisible();

    await page.goto('/profile/e2e_reader');
    await page.getByRole('link', { name: 'Favorited Articles' }).click();
    await expect(page).toHaveURL(/\/profile\/e2e_reader\/favorites$/);
    await expect(page.getByRole('heading', { name: article.title })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: article.title })).toBeVisible();

    await page.getByRole('button', { name: 'Unfavorite article' }).first().click();
    await expect(page.getByText('No articles are here... yet.')).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('5. comments create, reload persistence, and delete', async ({ page, request }) => {
    await resetDb(request);
    const { pageErrors, consoleErrors } = trackRuntimeErrors(page);

    const author = await registerUserApi(request, {
      username: 'e2e_post_author',
      email: 'e2e_post_author@example.com',
      password: 'password123',
    });
    await createArticleApi(request, author.token, {
      title: 'Commentable Article',
      description: 'Open for comments',
      body: 'Article waiting for comments.',
    });

    await page.goto('/register');
    await page.getByPlaceholder('Username').fill('e2e_commenter');
    await page.getByPlaceholder('Email').fill('e2e_commenter@example.com');
    await page.getByPlaceholder('Password').fill('secret123');
    await page.getByRole('button', { name: 'Sign up' }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.locator('[data-test="article-preview"] .preview-link').first().click();
    await expect(page).toHaveURL(/\/article\//);

    const commentInput = page.getByPlaceholder('Write a comment...');
    await commentInput.fill('Playwright E2E comment');
    await page.getByRole('button', { name: 'Post Comment' }).click();

    await expect(page.getByText('Playwright E2E comment')).toBeVisible();
    await expect(page.getByPlaceholder('Write a comment...')).toHaveValue('');

    await page.reload();
    await expect(page.getByText('Playwright E2E comment')).toBeVisible();

    await page.getByRole('button', { name: 'Delete comment' }).click();
    await expect(page.getByText('Playwright E2E comment')).toHaveCount(0);

    await page.reload();
    await expect(page.getByText('Playwright E2E comment')).toHaveCount(0);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('6. guest access control and expired-token recovery via jwtToken', async ({ page, request }) => {
    await resetDb(request);
    const { pageErrors } = trackRuntimeErrors(page);

    const author = await registerUserApi(request, {
      username: 'e2e_guest_author',
      email: 'e2e_guest_author@example.com',
      password: 'password123',
    });
    await createArticleApi(request, author.token, {
      title: 'Guest Feed Article',
      description: 'Visible to guests',
      body: 'Guest-readable content.',
    });

    await page.goto('/settings');
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/editor');
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/');
    await page
      .locator('[data-test="article-preview"]')
      .first()
      .getByRole('button', { name: 'Favorite article' })
      .click();
    await expect(page).toHaveURL(/\/login$/);

    await page.evaluate(() => {
      window.localStorage.setItem('jwtToken', 'invalid.jwt.token');
    });

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'conduit' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();

    const storedToken = await page.evaluate(() => window.localStorage.getItem('jwtToken'));
    expect(storedToken).toBeNull();

    await page.goto('/settings');
    await expect(page).toHaveURL(/\/login$/);

    expect(pageErrors).toEqual([]);
  });
});
