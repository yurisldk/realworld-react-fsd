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
import { userRegisterAction } from './actions/user-register.action';
import { RegisterPage } from './register.ui';

function renderRegisterRoute() {
  const router = createMemoryRouter(
    [
      {
        middleware: [loadUserMiddleware],
        HydrateFallback: () => null,
        children: [
          { path: '/', element: <div>Home destination</div> },
          {
            path: '/register',
            middleware: [redirectIfAuthenticatedMiddleware],
            Component: RegisterPage,
            action: userRegisterAction,
          },
        ],
      },
    ],
    { initialEntries: ['/register'] },
  );

  return render(<RouterProvider router={router} />);
}

describe('RegisterPage', () => {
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

  it('registers a new user, stores token, and redirects to /', async () => {
    const user = userEvent.setup();
    mswServer.use(
      http.post('http://api.test/api/users', () =>
        HttpResponse.json(
          {
            user: {
              email: 'new@example.com',
              token: 'new-jwt',
              username: 'newuser',
              bio: null,
              image: null,
            },
          },
          { status: 201 },
        ),
      ),
    );

    renderRegisterRoute();

    await user.type(await screen.findByPlaceholderText('Username'), 'newuser');
    await user.type(screen.getByPlaceholderText('Email'), 'new@example.com');
    await user.type(screen.getByPlaceholderText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign up' }));

    expect(await screen.findByText('Home destination')).toBeInTheDocument();
    expect(getToken()).toBe('new-jwt');
  });

  it('displays 409 conflict and network errors inline', async () => {
    const user = userEvent.setup();
    let mode: '409' | 'network' = '409';
    mswServer.use(
      http.post('http://api.test/api/users', () => {
        if (mode === '409') {
          return HttpResponse.json(
            { errors: { email: ['has already been taken'], username: ['has already been taken'] } },
            { status: 409 },
          );
        }
        return HttpResponse.error();
      }),
    );

    renderRegisterRoute();

    await user.type(await screen.findByPlaceholderText('Username'), 'alice');
    await user.type(screen.getByPlaceholderText('Email'), 'alice@example.com');
    await user.type(screen.getByPlaceholderText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign up' }));

    expect(await screen.findByText('email has already been taken')).toBeInTheDocument();
    expect(screen.getByText('username has already been taken')).toBeInTheDocument();
    expect(getToken()).toBeNull();

    mode = 'network';
    await user.click(screen.getByRole('button', { name: 'Sign up' }));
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

    renderRegisterRoute();

    expect(await screen.findByText('Home destination')).toBeInTheDocument();
  });
});
