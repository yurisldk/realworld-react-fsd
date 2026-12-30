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
import { articleCreateAction } from './actions/article-create.action';
import { articleUpdateAction } from './actions/article-update.action';
import { editorPageLoader } from './editor.loader';
import { EditorCreatePage, EditorUpdatePage } from './editor.ui';

const alice = {
  email: 'alice@example.com',
  token: 'alice-jwt',
  username: 'alice',
  bio: '',
  image: 'https://example.com/alice.png',
};

const existingArticle = {
  slug: 'hello-world-1',
  title: 'Hello World',
  description: 'Initial desc',
  body: 'Initial body',
  tagList: ['react', 'ts'],
  createdAt: '2026-05-25T10:00:00.000Z',
  updatedAt: '2026-05-25T10:00:00.000Z',
  favorited: false,
  favoritesCount: 0,
  author: {
    username: 'alice',
    bio: '',
    image: 'https://example.com/alice.png',
    following: false,
  },
};

function renderEditorRoute(initialEntry: string) {
  const router = createMemoryRouter(
    [
      {
        middleware: [loadUserMiddleware],
        HydrateFallback: () => null,
        children: [
          { path: '/login', element: <div>Login destination</div> },
          { path: '/article/:slug', element: <div>Article destination</div> },
          {
            path: '/editor',
            middleware: [requireAuthMiddleware],
            children: [
              {
                index: true,
                Component: EditorCreatePage,
                action: articleCreateAction,
              },
              {
                path: ':slug',
                loader: editorPageLoader,
                Component: EditorUpdatePage,
                action: articleUpdateAction,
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

describe('EditorPage', () => {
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

  it('redirects guests to /login', async () => {
    renderEditorRoute('/editor');

    expect(await screen.findByText('Login destination')).toBeInTheDocument();
  });

  it('creates an article with deduplicated tags and redirects to the created slug', async () => {
    const user = userEvent.setup();
    let capturedBody: unknown = null;

    setToken(alice.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: alice })),
      http.post('http://api.test/api/articles', async ({ request }) => {
        capturedBody = await request.json();
        return HttpResponse.json(
          {
            article: {
              ...existingArticle,
              slug: 'new-post-1',
              title: 'New Post',
              description: 'About it',
              body: 'Body content',
              tagList: ['react', 'fsd'],
            },
          },
          { status: 201 },
        );
      }),
    );

    renderEditorRoute('/editor');

    await user.type(await screen.findByPlaceholderText('Article Title'), 'New Post');
    await user.type(screen.getByPlaceholderText("What's this article about?"), 'About it');
    await user.type(screen.getByPlaceholderText('Write your article (in markdown)'), 'Body content');
    await user.type(screen.getByPlaceholderText('Enter tags'), 'react, fsd react');
    await user.click(screen.getByRole('button', { name: 'Publish Article' }));

    expect(await screen.findByText('Article destination')).toBeInTheDocument();
    expect(capturedBody).toEqual({
      article: {
        title: 'New Post',
        description: 'About it',
        body: 'Body content',
        tagList: ['react', 'fsd'],
      },
    });
  });

  it('updates an existing article and sends empty tagList when all tags are cleared', async () => {
    const user = userEvent.setup();
    let capturedBody: unknown = null;

    setToken(alice.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: alice })),
      http.get('http://api.test/api/articles/hello-world-1', () => HttpResponse.json({ article: existingArticle })),
      http.put('http://api.test/api/articles/hello-world-1', async ({ request }) => {
        capturedBody = await request.json();
        return HttpResponse.json({
          article: {
            ...existingArticle,
            slug: 'updated-title-1',
            title: 'Updated Title',
            tagList: [],
          },
        });
      }),
    );

    renderEditorRoute('/editor/hello-world-1');

    const titleInput = await screen.findByPlaceholderText('Article Title');
    const tagsInput = screen.getByPlaceholderText('Enter tags');
    expect(titleInput).toHaveValue('Hello World');
    expect(tagsInput).toHaveValue('react ts');

    await user.clear(titleInput);
    await user.type(titleInput, 'Updated Title');
    await user.clear(tagsInput);
    await user.click(screen.getByRole('button', { name: 'Publish Article' }));

    expect(await screen.findByText('Article destination')).toBeInTheDocument();
    expect(capturedBody).toEqual({
      article: {
        title: 'Updated Title',
        description: 'Initial desc',
        body: 'Initial body',
        tagList: [],
      },
    });
  });

  it('blocks non-author from editing another user article in the loader', async () => {
    setToken(alice.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: alice })),
      http.get('http://api.test/api/articles/other-post', () =>
        HttpResponse.json({
          article: {
            ...existingArticle,
            slug: 'other-post',
            author: { ...existingArticle.author, username: 'bob' },
          },
        }),
      ),
    );

    renderEditorRoute('/editor/other-post');

    expect(await screen.findByText('Could not load article')).toBeInTheDocument();
    expect(screen.getByText('You are not authorized to edit this article.')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Article Title')).not.toBeInTheDocument();
  });

  it('shows server 422 errors when publishing fails', async () => {
    const user = userEvent.setup();
    setToken(alice.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: alice })),
      http.post('http://api.test/api/articles', () =>
        HttpResponse.json({ errors: { title: ['must be unique'] } }, { status: 422 }),
      ),
    );

    renderEditorRoute('/editor');

    await user.type(await screen.findByPlaceholderText('Article Title'), 'Duplicate');
    await user.type(screen.getByPlaceholderText("What's this article about?"), 'Desc');
    await user.type(screen.getByPlaceholderText('Write your article (in markdown)'), 'Body');
    await user.click(screen.getByRole('button', { name: 'Publish Article' }));

    expect(await screen.findByText('title must be unique')).toBeInTheDocument();
  });
});
