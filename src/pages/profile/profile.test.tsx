import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { clearToken, setToken } from '~shared/api/auth-storage';
import { queryClient } from '~shared/api/queryClient';
import { loadUserMiddleware } from '~shared/lib/react-router/loadUserMiddleware';
import { requireAuthMiddleware } from '~shared/lib/react-router/requireAuthMiddleware';
import { mswServer } from '~shared/lib/test/msw-server';
import { DEFAULT_AVATAR_URL } from '~shared/ui/user-avatar/user-avatar.ui';
import { articleFavoriteToggleAction } from './actions/article-favorite-toggle.action';
import { profileFollowToggleAction } from './actions/profile-follow-toggle.action';
import { profilePageLoader } from './profile.loader';
import { profilePaths } from './profile.paths';
import { ProfilePage } from './profile.ui';

const aliceUser = {
  email: 'alice@example.com',
  token: 'alice-jwt',
  username: 'alice',
  bio: 'Alice bio',
  image: 'https://example.com/alice.png',
};

const bobProfile = {
  username: 'bob',
  bio: null,
  image: null,
  following: false,
};

const bobArticle = {
  slug: 'bob-article-1',
  title: 'Bob Post',
  description: 'Bob description',
  tagList: ['node'],
  createdAt: '2026-05-25T10:00:00.000Z',
  updatedAt: '2026-05-25T10:00:00.000Z',
  favorited: false,
  favoritesCount: 0,
  author: bobProfile,
};

function renderProfileRoute(initialEntry: string) {
  const router = createMemoryRouter(
    [
      {
        middleware: [loadUserMiddleware],
        HydrateFallback: () => null,
        children: [
          { path: '/login', element: <div>Login destination</div> },
          { path: '/settings', element: <div>Settings destination</div> },
          {
            path: '/profile/:username',
            children: [
              {
                index: true,
                loader: profilePageLoader,
                Component: ProfilePage,
              },
              {
                path: profilePaths.favorites,
                loader: profilePageLoader,
                Component: ProfilePage,
              },
              {
                path: profilePaths.followToggle,
                middleware: [requireAuthMiddleware],
                action: profileFollowToggleAction,
              },
              {
                path: profilePaths.favoriteToggle,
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

  return { router, ...render(<RouterProvider router={router} />) };
}

describe('ProfilePage', () => {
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

  it('shows Edit Profile Settings on own profile and canonicalizes spoofed author query param to clean URL', async () => {
    let observedAuthorParam: string | null = null;
    setToken(aliceUser.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: aliceUser })),
      http.get('http://api.test/api/profiles/alice', () =>
        HttpResponse.json({
          profile: {
            username: 'alice',
            bio: 'Alice bio',
            image: 'https://example.com/alice.png',
            following: false,
          },
        }),
      ),
      http.get('http://api.test/api/articles', ({ request }) => {
        observedAuthorParam = new URL(request.url).searchParams.get('author');
        return HttpResponse.json({ articles: [], articlesCount: 0 });
      }),
    );

    const { router } = renderProfileRoute('/profile/alice?author=bob');

    expect(await screen.findByRole('link', { name: /Edit Profile Settings/i })).toHaveAttribute('href', '/settings');
    expect(await screen.findByText('No articles are here... yet.')).toBeInTheDocument();
    expect(observedAuthorParam).toBe('alice');
    expect(router.state.location.pathname).toBe('/profile/alice');
    expect(router.state.location.search).toBe('');
  });

  it('renders default avatar for null image, toggles follow, and switches to /profile/:username/favorites', async () => {
    const user = userEvent.setup();
    let isFollowingBob = false;

    setToken(aliceUser.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: aliceUser })),
      http.get('http://api.test/api/profiles/bob', () =>
        HttpResponse.json({ profile: { ...bobProfile, following: isFollowingBob } }),
      ),
      http.post('http://api.test/api/profiles/bob/follow', () => {
        isFollowingBob = true;
        return HttpResponse.json({ profile: { ...bobProfile, following: true } });
      }),
      http.get('http://api.test/api/articles', ({ request }) => {
        const params = new URL(request.url).searchParams;
        if (params.get('favorited') === 'bob') {
          return HttpResponse.json({
            articles: [{ ...bobArticle, slug: 'fav-post', title: 'Favorited Post' }],
            articlesCount: 1,
          });
        }

        if (params.get('offset') === '20') {
          return HttpResponse.json({ articles: [], articlesCount: 12 });
        }

        return HttpResponse.json({ articles: [bobArticle], articlesCount: 1 });
      }),
    );

    const { router } = renderProfileRoute('/profile/bob?offset=20');

    expect(await screen.findByText('No articles are here... yet.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'bob' })).toHaveAttribute('src', DEFAULT_AVATAR_URL);
    expect(screen.getByRole('link', { name: '1' })).toHaveAttribute('href', '/profile/bob');

    await user.click(screen.getByRole('button', { name: 'Follow user' }));
    expect(await screen.findByRole('button', { name: 'Unfollow user' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Favorited Articles' }));
    expect(await screen.findByRole('heading', { name: 'Favorited Post' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/profile/bob/favorites');
    expect(router.state.location.search).toBe('');
  });

  it('canonicalizes legacy ?favorited query param to /profile/:username/favorites', async () => {
    mswServer.use(
      http.get('http://api.test/api/profiles/bob', () => HttpResponse.json({ profile: bobProfile })),
      http.get('http://api.test/api/articles', () =>
        HttpResponse.json({
          articles: [{ ...bobArticle, slug: 'fav-post', title: 'Favorited Post' }],
          articlesCount: 1,
        }),
      ),
    );

    const { router } = renderProfileRoute('/profile/bob?favorited=bob');

    expect(await screen.findByRole('heading', { name: 'Favorited Post' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/profile/bob/favorites');
    expect(router.state.location.search).toBe('');
  });

  it('redirects guest to /login when clicking Follow and renders independent error cards on failure', async () => {
    const user = userEvent.setup();
    mswServer.use(
      http.get('http://api.test/api/profiles/bob', () => HttpResponse.json({ profile: bobProfile })),
      http.get('http://api.test/api/articles', () =>
        HttpResponse.json({ errors: { body: ['Feed unavailable'] } }, { status: 500 }),
      ),
    );

    renderProfileRoute('/profile/bob');

    expect(await screen.findByText('Could not load profile feed')).toBeInTheDocument();
    expect(screen.getByText('Feed unavailable')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Follow user' }));
    expect(await screen.findByText('Login destination')).toBeInTheDocument();
  });
});
