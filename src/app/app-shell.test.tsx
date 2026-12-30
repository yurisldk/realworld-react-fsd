import { afterAll, afterEach, beforeAll, describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, redirect, RouterProvider } from 'react-router';
import { clearToken, setToken } from '~shared/api/auth-storage';
import { queryClient } from '~shared/api/queryClient';
import { loadUserMiddleware } from '~shared/lib/react-router/loadUserMiddleware';
import { mswServer } from '~shared/lib/test/msw-server';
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

  it('renders guest links and keeps Home active only on exact / route', async () => {
    renderShell('/login');

    expect(await screen.findByText('Login content')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign up' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveClass('active');
  });

  it('renders authenticated links and omits broken avatar img when user image is empty', async () => {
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
    );

    renderShell('/settings');

    expect(await screen.findByText('Settings content')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /New Article/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /alice/i })).toHaveAttribute('href', '/profile/alice');
    expect(screen.queryByRole('img', { name: 'alice' })).not.toBeInTheDocument();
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
