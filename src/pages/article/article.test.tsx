import { render, screen, waitFor } from '@testing-library/react';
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
import { articleDeleteAction } from './actions/article-delete.action';
import { articleFavoriteToggleAction } from './actions/article-favorite-toggle.action';
import { commentCreateAction } from './actions/comment-create.action';
import { commentDeleteAction } from './actions/comment-delete.action';
import { profileFollowToggleAction } from './actions/profile-follow-toggle.action';
import { articlePageLoader } from './article.loader';
import { articlePaths } from './article.paths';
import { ArticlePage } from './article.ui';

const bobUser = {
  email: 'bob@example.com',
  token: 'bob-jwt',
  username: 'bob',
  bio: null,
  image: null,
};

const aliceUser = {
  email: 'alice@example.com',
  token: 'alice-jwt',
  username: 'alice',
  bio: null,
  image: null,
};

const sampleArticle = {
  slug: 'test-article-1',
  title: 'Test Article',
  description: 'Short desc',
  body: '## Subheading\n\nFull **markdown** body <script>alert(1)</script>',
  tagList: ['react'],
  createdAt: '2026-05-25T10:00:00.000Z',
  updatedAt: '2026-05-25T10:00:00.000Z',
  favorited: false,
  favoritesCount: 1,
  author: {
    username: 'alice',
    bio: null,
    image: null,
    following: false,
  },
};

function renderArticleRoute(initialEntry = '/article/test-article-1') {
  const router = createMemoryRouter(
    [
      {
        middleware: [loadUserMiddleware],
        children: [
          { path: '/', element: <div>Home destination</div> },
          { path: '/login', element: <div>Login destination</div> },
          { path: '/editor/:slug', element: <div>Editor destination</div> },
          {
            path: '/article/:slug',
            loader: articlePageLoader,
            Component: ArticlePage,
            HydrateFallback: () => null,
            children: [
              { path: articlePaths.delete, middleware: [requireAuthMiddleware], action: articleDeleteAction },
              {
                path: articlePaths.followToggle,
                middleware: [requireAuthMiddleware],
                action: profileFollowToggleAction,
              },
              {
                path: articlePaths.favoriteToggle,
                middleware: [requireAuthMiddleware],
                action: articleFavoriteToggleAction,
              },
              { path: articlePaths.comments, middleware: [requireAuthMiddleware], action: commentCreateAction },
              { path: articlePaths.comment, middleware: [requireAuthMiddleware], action: commentDeleteAction },
            ],
          },
        ],
      },
    ],
    { initialEntries: [initialEntry] },
  );

  return render(<RouterProvider router={router} />);
}

describe('ArticlePage', () => {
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

  it('renders sanitized markdown, default avatars, Favorite Article label, and redirects guest on Favorite click', async () => {
    const user = userEvent.setup();
    mswServer.use(
      http.get('http://api.test/api/articles/test-article-1', () => HttpResponse.json({ article: sampleArticle })),
      http.get('http://api.test/api/articles/test-article-1/comments', () => HttpResponse.json({ comments: [] })),
    );

    renderArticleRoute();

    expect(await screen.findByRole('heading', { name: 'Test Article' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Subheading' })).toBeInTheDocument();
    expect(screen.getByText('markdown').tagName).toBe('STRONG');
    expect(document.querySelector('script')).toBeNull();
    expect(screen.getAllByRole('img', { name: 'alice' })[0]).toHaveAttribute('src', DEFAULT_AVATAR_URL);
    expect(await screen.findByText(/to add comments/i)).toBeInTheDocument();

    const favoriteButtons = screen.getAllByRole('button', { name: 'Favorite article' });
    expect(favoriteButtons[0]).toHaveTextContent(/Favorite\s+Article/);
    await user.click(favoriteButtons[0]);

    expect(await screen.findByText('Login destination')).toBeInTheDocument();
  });

  it('syncs optimistic follow and favorite across both action bars and shows inline errors on failure', async () => {
    const user = userEvent.setup();
    let isFavorited = false;

    setToken(bobUser.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: bobUser })),
      http.get('http://api.test/api/articles/test-article-1', () =>
        HttpResponse.json({
          article: {
            ...sampleArticle,
            favorited: isFavorited,
            favoritesCount: isFavorited ? 2 : 1,
          },
        }),
      ),
      http.get('http://api.test/api/articles/test-article-1/comments', () => HttpResponse.json({ comments: [] })),
      http.post('http://api.test/api/articles/test-article-1/favorite', () => {
        isFavorited = true;
        return HttpResponse.json({
          article: { ...sampleArticle, favorited: true, favoritesCount: 2 },
        });
      }),
      http.post('http://api.test/api/profiles/alice/follow', () =>
        HttpResponse.json({ errors: { body: ['Follow failed'] } }, { status: 500 }),
      ),
    );

    renderArticleRoute();

    const favButtons = await screen.findAllByRole('button', { name: 'Favorite article' });
    expect(favButtons).toHaveLength(2);
    await user.click(favButtons[0]);

    const unfavButtons = await screen.findAllByRole('button', { name: 'Unfavorite article' });
    expect(unfavButtons).toHaveLength(2);
    expect(unfavButtons[1]).toHaveTextContent(/Unfavorite\s+Article/);
    expect(unfavButtons[1]).toHaveTextContent('(2)');

    const followButtons = screen.getAllByRole('button', { name: 'Follow author' });
    await user.click(followButtons[0]);

    expect((await screen.findAllByText('Follow failed')).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: 'Follow author' })).toHaveLength(2);
  });

  it('allows author to delete their own article and redirects to home', async () => {
    const user = userEvent.setup();
    setToken(aliceUser.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: aliceUser })),
      http.get('http://api.test/api/articles/test-article-1', () => HttpResponse.json({ article: sampleArticle })),
      http.get('http://api.test/api/articles/test-article-1/comments', () => HttpResponse.json({ comments: [] })),
      http.delete('http://api.test/api/articles/test-article-1', () => new HttpResponse(null, { status: 204 })),
    );

    renderArticleRoute();

    const deleteButtons = await screen.findAllByRole('button', { name: /Delete Article/i });
    await user.click(deleteButtons[0]);

    expect(await screen.findByText('Home destination')).toBeInTheDocument();
  });

  it('creates a comment (201), renders default avatars, resets the form, and deletes only own comments', async () => {
    const user = userEvent.setup();
    let comments = [
      {
        id: 1,
        body: 'Alice comment',
        createdAt: '2026-05-25T10:00:00.000Z',
        updatedAt: '2026-05-25T10:00:00.000Z',
        author: { username: 'alice', bio: null, image: null, following: false },
      },
    ];

    setToken(bobUser.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: bobUser })),
      http.get('http://api.test/api/articles/test-article-1', () => HttpResponse.json({ article: sampleArticle })),
      http.get('http://api.test/api/articles/test-article-1/comments', () => HttpResponse.json({ comments })),
      http.post('http://api.test/api/articles/test-article-1/comments', async ({ request }) => {
        const payload = (await request.json()) as { comment: { body: string } };
        const created = {
          id: 2,
          body: payload.comment.body,
          createdAt: '2026-05-25T11:00:00.000Z',
          updatedAt: '2026-05-25T11:00:00.000Z',
          author: { username: 'bob', bio: null, image: null, following: false },
        };
        comments = [created, ...comments];
        return HttpResponse.json({ comment: created }, { status: 201 });
      }),
      http.delete('http://api.test/api/articles/test-article-1/comments/2', () => {
        comments = comments.filter((c) => c.id !== 2);
        return new HttpResponse(null, { status: 204 });
      }),
    );

    renderArticleRoute();

    expect(await screen.findByText('Alice comment')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'bob' })).toHaveAttribute('src', DEFAULT_AVATAR_URL);
    expect(screen.queryByRole('button', { name: 'Delete comment' })).not.toBeInTheDocument();

    const textarea = screen.getByPlaceholderText('Write a comment...');
    await user.type(textarea, 'Bob comment');
    await user.click(screen.getByRole('button', { name: 'Post Comment' }));

    expect(await screen.findByText('Bob comment')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Write a comment...')).toHaveValue('');

    const deleteCommentBtn = screen.getByRole('button', { name: 'Delete comment' });
    await user.click(deleteCommentBtn);

    await waitFor(() => {
      expect(screen.queryByText('Bob comment')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Alice comment')).toBeInTheDocument();
  });

  it('displays inline connection error when posting a comment fails due to network failure', async () => {
    const user = userEvent.setup();
    setToken(bobUser.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: bobUser })),
      http.get('http://api.test/api/articles/test-article-1', () => HttpResponse.json({ article: sampleArticle })),
      http.get('http://api.test/api/articles/test-article-1/comments', () => HttpResponse.json({ comments: [] })),
      http.post('http://api.test/api/articles/test-article-1/comments', () => HttpResponse.error()),
    );

    renderArticleRoute();

    await user.type(await screen.findByPlaceholderText('Write a comment...'), 'Offline comment');
    await user.click(screen.getByRole('button', { name: 'Post Comment' }));

    expect(await screen.findByText(/Unable to connect/i)).toBeInTheDocument();
  });

  it('renders only article error card without comments section when article returns 404', async () => {
    mswServer.use(
      http.get('http://api.test/api/articles/missing-slug', () =>
        HttpResponse.json({ errors: { article: ['not found'] } }, { status: 404 }),
      ),
      http.get('http://api.test/api/articles/missing-slug/comments', () =>
        HttpResponse.json({ errors: { article: ['not found'] } }, { status: 404 }),
      ),
    );

    renderArticleRoute('/article/missing-slug');

    expect(await screen.findByText('Could not load article')).toBeInTheDocument();
    expect(screen.getByText('article not found')).toBeInTheDocument();
    expect(screen.queryByText('Could not load comments')).not.toBeInTheDocument();
    expect(screen.queryByText(/to add comments/i)).not.toBeInTheDocument();
  });
});
