import { afterAll, afterEach, beforeAll, describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { queryClient } from '~shared/api/queryClient';
import { mswServer } from '~shared/lib/test/msw-server';
import { articleFavoriteToggleAction } from './actions/article-favorite-toggle.action';
import { homePageLoader } from './home.loader';
import { homePaths } from './home.paths';
import { HomePage } from './home.ui';

const demoArticle = {
  slug: 'optimistic-article',
  title: 'Optimistic UI in React Router',
  description: 'Testing deferred loaders and fetchers',
  tagList: ['react'],
  createdAt: '2026-05-25T10:00:00.000Z',
  updatedAt: '2026-05-25T10:00:00.000Z',
  favorited: false,
  favoritesCount: 2,
  author: {
    username: 'alice',
    bio: 'Writer',
    image: 'https://example.com/alice.png',
    following: false,
  },
};

function renderHomeRoute(initialEntry = '/?limit=10&offset=0') {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        Component: HomePage,
        loader: homePageLoader,
        HydrateFallback: () => null,
        children: [
          {
            path: homePaths.favoriteToggle,
            action: articleFavoriteToggleAction,
          },
        ],
      },
    ],
    { initialEntries: [initialEntry] },
  );

  return render(<RouterProvider router={router} />);
}

describe('HomePage', () => {
  beforeAll(() => {
    mswServer.listen({ onUnhandledRequest: 'error' });
  });

  afterEach(() => {
    mswServer.resetHandlers();
    queryClient.clear();
  });

  afterAll(() => {
    mswServer.close();
  });

  it('loads articles and popular tags and updates favorite count optimistically while toggling', async () => {
    const user = userEvent.setup();
    let isFavoritedOnServer = false;
    let resolveFavoriteRequest: () => void = () => {};
    const favoriteGate = new Promise<void>((resolve) => {
      resolveFavoriteRequest = resolve;
    });

    mswServer.use(
      http.get('http://api.test/api/articles', () =>
        HttpResponse.json({
          articles: [
            {
              ...demoArticle,
              favorited: isFavoritedOnServer,
              favoritesCount: isFavoritedOnServer ? 3 : 2,
            },
          ],
          articlesCount: 1,
        }),
      ),
      http.get('http://api.test/api/tags', () => HttpResponse.json({ tags: ['react', 'typescript'] })),
      http.post('http://api.test/api/articles/optimistic-article/favorite', async () => {
        await favoriteGate;
        isFavoritedOnServer = true;
        return HttpResponse.json({
          article: {
            ...demoArticle,
            body: 'Full body',
            favorited: true,
            favoritesCount: 3,
          },
        });
      }),
    );

    renderHomeRoute();

    expect(await screen.findByRole('heading', { name: 'Optimistic UI in React Router' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'typescript' })).toBeInTheDocument();

    const favoriteButton = screen.getByRole('button', { name: 'Favorite article' });
    expect(favoriteButton).toHaveTextContent('2');

    await user.click(favoriteButton);

    // Optimistic state updates immediately before the HTTP request resolves
    const unfavoriteButton = await screen.findByRole('button', { name: 'Unfavorite article' });
    expect(unfavoriteButton).toHaveTextContent('3');

    resolveFavoriteRequest();

    expect(await screen.findByRole('button', { name: 'Unfavorite article' })).toHaveTextContent('3');
  });
});
