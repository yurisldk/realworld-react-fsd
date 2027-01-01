import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, redirect, RouterProvider } from 'react-router';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { clearToken, getToken, setToken } from '~shared/api/auth-storage';
import { queryClient } from '~shared/api/queryClient';
import { loadUserMiddleware } from '~shared/lib/react-router/loadUserMiddleware';
import { mswServer } from '~shared/lib/test/msw-server';
import { DEFAULT_AVATAR_URL } from '~shared/ui/user-avatar/user-avatar.ui';
import { page404Route } from '~pages/page-404/page-404.route';
import { Layout } from './app-layout.ui';
import { appLoader } from './app.loader';
import { RootErrorBoundary } from './browser-router';

function renderShell(initialEntry: string, extraRoutes: Parameters<typeof createMemoryRouter>[0] = []) {
  const router = createMemoryRouter(
    [
      {
        id: 'root',
        middleware: [loadUserMiddleware],
        Component: Layout,
        loader: appLoader,
        ErrorBoundary: RootErrorBoundary,
        HydrateFallback: () => null,
        children: [
          { index: true, element: <div>Home content</div> },
          { path: '/settings', element: <div>Settings content</div> },
          { path: '/login', element: <div>Login content</div> },
          ...extraRoutes,
        ],
      },
      page404Route,
      {
        path: '*',
        loader: async () => redirect('/404'),
      },
    ],
    { initialEntries: [initialEntry] },
  );

  return render(<RouterProvider router={router} />);
}

describe('App Shell', () => {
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

  it('renders guest links, keeps Home active only on exact / route, and omits Thinkster footer link', async () => {
    renderShell('/login');

    expect(await screen.findByText('Login content')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign up' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveClass('active');
    expect(screen.queryByRole('link', { name: /Thinkster/i })).not.toBeInTheDocument();
  });

  it('renders authenticated links with default-avatar.svg fallback when user image is null', async () => {
    setToken('alice-jwt');
    mswServer.use(
      http.get('http://api.test/api/user', () =>
        HttpResponse.json({
          user: {
            email: 'alice@example.com',
            token: 'alice-jwt',
            username: 'alice',
            bio: null,
            image: null,
          },
        }),
      ),
    );

    renderShell('/settings');

    expect(await screen.findByText('Settings content')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /New Article/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /alice/i })).toHaveAttribute('href', '/profile/alice');
    expect(screen.getByRole('img', { name: 'alice' })).toHaveAttribute('src', DEFAULT_AVATAR_URL);
  });

  it('keeps navbar and content working on /user 500 error, preserves token, and recovers on Retry session', async () => {
    const user = userEvent.setup();
    let shouldFail = true;

    setToken('alice-jwt');
    mswServer.use(
      http.get('http://api.test/api/user', () => {
        if (shouldFail) {
          return HttpResponse.json({ errors: { body: ['Service unavailable'] } }, { status: 500 });
        }

        return HttpResponse.json({
          user: {
            email: 'alice@example.com',
            token: 'alice-jwt',
            username: 'alice',
            bio: null,
            image: null,
          },
        });
      }),
    );

    renderShell('/');

    expect(await screen.findByText('Home content')).toBeInTheDocument();
    expect(getToken()).toBe('alice-jwt');
    const retryButton = screen.getByRole('button', { name: 'Retry session' });
    expect(retryButton).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();

    shouldFail = false;
    await user.click(retryButton);

    expect(await screen.findByRole('link', { name: /alice/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry session' })).not.toBeInTheDocument();
  });

  it('renders RootErrorBoundary with login link for 401 and home/retry controls for 500', async () => {
    renderShell('/boom-401', [
      {
        path: '/boom-401',
        loader: async () => {
          throw new Response('Session expired', { status: 401 });
        },
        element: <div />,
      },
    ]);

    expect(await screen.findByText('Authentication expired')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to login' })).toHaveAttribute('href', '/login');
  });

  it('renders RootErrorBoundary recovery links for non-401 errors', async () => {
    renderShell('/boom-500', [
      {
        path: '/boom-500',
        loader: async () => {
          throw new Response('Internal server error', { status: 500 });
        },
        element: <div />,
      },
    ]);

    expect(await screen.findByText('Page unavailable')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('redirects unknown paths to /404 page', async () => {
    renderShell('/does-not-exist');

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go back home' })).toHaveAttribute('href', '/');
  });
});
