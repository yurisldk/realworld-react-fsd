import { afterAll, afterEach, beforeAll, describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { clearToken, setToken } from '~shared/api/auth-storage';
import { queryClient } from '~shared/api/queryClient';
import { loadUserMiddleware } from '~shared/lib/react-router/loadUserMiddleware';
import { requireAuthMiddleware } from '~shared/lib/react-router/requireAuthMiddleware';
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
        middleware: [loadUserMiddleware],
        HydrateFallback: () => null,
        children: [
          { path: '/login', element: <div>Login destination</div> },
          {
            path: '/',
            Component: HomePage,
            loader: homePageLoader,
            children: [
              {
                path: homePaths.favoriteToggle,
                middleware: [requireAuthMiddleware],
                action: articleFavoriteToggleAction,
              },
            ],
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
    clearToken();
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

    setToken('alice-jwt');
    mswServer.use(
      http.get('http://api.test/api/user', () =>
        HttpResponse.json({
          user: {
            email: 'alice@example.com',
            token: 'alice-jwt',
            username: 'alice',
            bio: '',
            image: '',
          },
        }),
      ),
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

  it('canonicalizes guest personal feed to global feed and redirects guest clicking favorite to /login', async () => {
    const user = userEvent.setup();
    mswServer.use(
      http.get('http://api.test/api/articles', () => HttpResponse.json({ articles: [demoArticle], articlesCount: 1 })),
      http.get('http://api.test/api/tags', () => HttpResponse.json({ tags: ['react'] })),
    );

    renderHomeRoute('/?feed=personal&limit=10&offset=0');

    expect(await screen.findByRole('heading', { name: 'Optimistic UI in React Router' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Your Feed' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Favorite article' }));
    expect(await screen.findByText('Login destination')).toBeInTheDocument();
  });

  it('supports tag filtering, personal feed for logged-in users, and inline error rollback on favorite failure', async () => {
    const user = userEvent.setup();
    setToken('alice-jwt');
    mswServer.use(
      http.get('http://api.test/api/user', () =>
        HttpResponse.json({
          user: {
            email: 'alice@example.com',
            token: 'alice-jwt',
            username: 'alice',
            bio: '',
            image: '',
          },
        }),
      ),
      http.get('http://api.test/api/tags', () => HttpResponse.json({ tags: ['react', 'fsd'] })),
      http.get('http://api.test/api/articles', ({ request }) => {
        const tag = new URL(request.url).searchParams.get('tag');
        if (tag === 'fsd') {
          return HttpResponse.json({
            articles: [{ ...demoArticle, slug: 'fsd-post', title: 'FSD Post' }],
            articlesCount: 1,
          });
        }
        return HttpResponse.json({ articles: [demoArticle], articlesCount: 1 });
      }),
      http.get('http://api.test/api/articles/feed', () =>
        HttpResponse.json({
          articles: [{ ...demoArticle, slug: 'followed-post', title: 'Followed Post' }],
          articlesCount: 1,
        }),
      ),
      http.post('http://api.test/api/articles/optimistic-article/favorite', () =>
        HttpResponse.json({ errors: { body: ['Favorite failed'] } }, { status: 500 }),
      ),
    );

    renderHomeRoute();

    expect(await screen.findByRole('heading', { name: 'Optimistic UI in React Router' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Favorite article' }));
    expect(await screen.findByText('Favorite failed')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Favorite article' })).toHaveTextContent('2');

    await user.click(screen.getByRole('link', { name: 'fsd' }));
    expect(await screen.findByText('#fsd')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'FSD Post' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Your Feed' }));
    expect(await screen.findByRole('heading', { name: 'Followed Post' })).toBeInTheDocument();
  });

  it('renders empty state with pagination on out-of-range offset and independent error cards', async () => {
    mswServer.use(
      http.get('http://api.test/api/articles', () => HttpResponse.json({ articles: [], articlesCount: 15 })),
      http.get('http://api.test/api/tags', () =>
        HttpResponse.json({ errors: { body: ['Tags unavailable'] } }, { status: 500 }),
      ),
    );

    renderHomeRoute('/?limit=10&offset=50');

    expect(await screen.findByText('No articles are here... yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '1' })).toBeInTheDocument();
    expect(await screen.findByText('Could not load tags')).toBeInTheDocument();
    expect(screen.getByText('Tags unavailable')).toBeInTheDocument();
  });
});
