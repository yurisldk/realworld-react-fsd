import { afterAll, afterEach, beforeAll, describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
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
          { path: '/settings', element: <div>Settings destination</div> },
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

  it('stores the token and redirects to /settings after successful sign in', async () => {
    const user = userEvent.setup();
    mswServer.use(
      http.post('http://api.test/api/users/login', () =>
        HttpResponse.json({
          user: {
            email: 'alice@example.com',
            token: 'fresh-jwt',
            username: 'alice',
            bio: '',
            image: '',
          },
        }),
      ),
    );
    renderLoginRoute();

    await user.type(await screen.findByPlaceholderText('Email'), 'alice@example.com');
    await user.type(screen.getByPlaceholderText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Settings destination')).toBeInTheDocument();
    expect(getToken()).toBe('fresh-jwt');
  });

  it('displays server validation errors when login fails with 422', async () => {
    const user = userEvent.setup();
    mswServer.use(
      http.post('http://api.test/api/users/login', () =>
        HttpResponse.json({ errors: { 'email or password': ['is invalid'] } }, { status: 422 }),
      ),
    );
    renderLoginRoute();

    await user.type(await screen.findByPlaceholderText('Email'), 'alice@example.com');
    await user.type(screen.getByPlaceholderText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('email or password is invalid')).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });

  it('displays inline error instead of crashing when login returns 401', async () => {
    const user = userEvent.setup();
    mswServer.use(
      http.post('http://api.test/api/users/login', () =>
        HttpResponse.json({ errors: { 'email or password': ['is invalid'] } }, { status: 401 }),
      ),
    );
    renderLoginRoute();

    await user.type(await screen.findByPlaceholderText('Email'), 'alice@example.com');
    await user.type(screen.getByPlaceholderText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('email or password is invalid')).toBeInTheDocument();
    expect(getToken()).toBeNull();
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
            bio: '',
            image: '',
          },
        }),
      ),
    );

    renderLoginRoute();

    expect(await screen.findByText('Home destination')).toBeInTheDocument();
  });
});
