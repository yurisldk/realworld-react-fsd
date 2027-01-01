import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { clearToken, getToken, setToken } from '~shared/api/auth-storage';
import { queryClient } from '~shared/api/queryClient';
import { loadUserMiddleware } from '~shared/lib/react-router/loadUserMiddleware';
import { redirectIfAuthenticatedMiddleware } from '~shared/lib/react-router/redirectIfAuthenticatedMiddleware';
import { mswServer } from '~shared/lib/test/msw-server';
import { userLoginAction } from './actions/user-login.action';
import { LoginPage } from './login.ui';

function renderLoginRoute() {
  const router = createMemoryRouter(
    [
      {
        middleware: [loadUserMiddleware],
        HydrateFallback: () => null,
        children: [
          { path: '/', element: <div>Home destination</div> },
          {
            path: '/login',
            middleware: [redirectIfAuthenticatedMiddleware],
            Component: LoginPage,
            action: userLoginAction,
          },
        ],
      },
    ],
    { initialEntries: ['/login'] },
  );

  return render(<RouterProvider router={router} />);
}

describe('LoginPage', () => {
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

  it('stores the token and redirects to / after successful sign in', async () => {
    const user = userEvent.setup();
    mswServer.use(
      http.post('http://api.test/api/users/login', () =>
        HttpResponse.json({
          user: {
            email: 'alice@example.com',
            token: 'fresh-jwt',
            username: 'alice',
            bio: null,
            image: null,
          },
        }),
      ),
    );
    renderLoginRoute();

    await user.type(await screen.findByPlaceholderText('Email'), 'alice@example.com');
    await user.type(screen.getByPlaceholderText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Home destination')).toBeInTheDocument();
    expect(getToken()).toBe('fresh-jwt');
  });

  it('displays inline Conduit errors on invalid email, 401, 500, and network failures', async () => {
    const user = userEvent.setup();
    let mode: '401' | '500' | 'network' = '401';
    mswServer.use(
      http.post('http://api.test/api/users/login', () => {
        if (mode === '401') {
          return HttpResponse.json({ errors: { credentials: ['invalid'] } }, { status: 401 });
        }
        if (mode === '500') {
          return HttpResponse.json({ errors: { body: ['Server error'] } }, { status: 500 });
        }
        return HttpResponse.error();
      }),
    );
    renderLoginRoute();

    await user.type(await screen.findByPlaceholderText('Email'), 'not-an-email');
    await user.type(screen.getByPlaceholderText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(/email/i)).toBeInTheDocument();

    await user.clear(screen.getByPlaceholderText('Email'));
    await user.type(screen.getByPlaceholderText('Email'), 'alice@example.com');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('credentials invalid')).toBeInTheDocument();
    expect(getToken()).toBeNull();

    mode = '500';
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Server error')).toBeInTheDocument();

    mode = 'network';
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(/Unable to connect/i)).toBeInTheDocument();
  });

  it('redirects already authenticated users to /', async () => {
    setToken('active-jwt');
    mswServer.use(
      http.get('http://api.test/api/user', () =>
        HttpResponse.json({
          user: {
            email: 'alice@example.com',
            token: 'active-jwt',
            username: 'alice',
            bio: null,
            image: null,
          },
        }),
      ),
    );

    renderLoginRoute();

    expect(await screen.findByText('Home destination')).toBeInTheDocument();
  });
});
