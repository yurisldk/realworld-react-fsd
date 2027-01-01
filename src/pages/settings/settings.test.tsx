import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { clearToken, getToken, setToken } from '~shared/api/auth-storage';
import { queryClient } from '~shared/api/queryClient';
import { loadUserMiddleware } from '~shared/lib/react-router/loadUserMiddleware';
import { requireAuthMiddleware } from '~shared/lib/react-router/requireAuthMiddleware';
import { mswServer } from '~shared/lib/test/msw-server';
import { userLogoutAction } from './actions/user-logout.action';
import { userUpdateAction } from './actions/user-update.action';
import { settingsPageLoader } from './settings.loader';
import { settingsPaths } from './settings.paths';
import { SettingsPage } from './settings.ui';

const currentUser = {
  email: 'alice@example.com',
  token: 'alice-jwt',
  username: 'alice',
  bio: null,
  image: null,
};

function renderSettingsRoute() {
  const router = createMemoryRouter(
    [
      {
        middleware: [loadUserMiddleware],
        children: [
          { path: '/', element: <div>Home destination</div> },
          { path: '/login', element: <div>Login destination</div> },
          { path: '/profile/:username', element: <div>Profile destination</div> },
          {
            path: '/settings',
            middleware: [requireAuthMiddleware],
            loader: settingsPageLoader,
            Component: SettingsPage,
            HydrateFallback: () => null,
            children: [
              { path: settingsPaths.update, action: userUpdateAction },
              { path: settingsPaths.logout, action: userLogoutAction },
            ],
          },
        ],
      },
    ],
    { initialEntries: ['/settings'] },
  );

  return { router, ...render(<RouterProvider router={router} />) };
}

describe('SettingsPage', () => {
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
    renderSettingsRoute();

    expect(await screen.findByText('Login destination')).toBeInTheDocument();
  });

  it('loads null image/bio, renders text image input and single submit button, omits empty password, and redirects to profile', async () => {
    const user = userEvent.setup();
    let capturedBody: unknown = null;

    setToken(currentUser.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: currentUser })),
      http.put('http://api.test/api/user', async ({ request }) => {
        capturedBody = await request.json();
        return HttpResponse.json({
          user: {
            ...currentUser,
            bio: 'Updated bio',
            token: 'refreshed-jwt',
          },
        });
      }),
    );

    const { router } = renderSettingsRoute();

    const imageInput = await screen.findByPlaceholderText('URL of profile picture');
    const bioInput = screen.getByPlaceholderText('Short bio about you');
    expect(imageInput).toHaveAttribute('type', 'text');
    expect(imageInput).toHaveValue('');
    expect(bioInput).toHaveValue('');
    expect(screen.getByPlaceholderText('Username')).toHaveValue('alice');
    expect(document.querySelectorAll('button[type="submit"]')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Or click here to logout.' })).toHaveAttribute('type', 'button');

    await user.type(bioInput, 'Updated bio');
    await user.click(screen.getByRole('button', { name: 'Update Settings' }));

    expect(await screen.findByText('Profile destination')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/profile/alice');
    expect(getToken()).toBe('refreshed-jwt');
    expect(capturedBody).toEqual({
      user: {
        image: '',
        username: 'alice',
        bio: 'Updated bio',
        email: 'alice@example.com',
      },
    });
  });

  it('preserves valid password characters and redirects to updated username profile', async () => {
    const user = userEvent.setup();
    let capturedBody: unknown = null;

    setToken(currentUser.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: currentUser })),
      http.put('http://api.test/api/user', async ({ request }) => {
        capturedBody = await request.json();
        return HttpResponse.json({ user: { ...currentUser, username: 'alice_new' } });
      }),
    );

    const { router } = renderSettingsRoute();

    const passwordInput = await screen.findByPlaceholderText('New Password');
    await user.type(passwordInput, 'new-secret-123');
    await user.click(screen.getByRole('button', { name: 'Update Settings' }));

    expect(await screen.findByText('Profile destination')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/profile/alice_new');
    expect(capturedBody).toMatchObject({
      user: { password: 'new-secret-123' },
    });
  });

  it('displays 401, 422, and network errors inline without crashing', async () => {
    const user = userEvent.setup();
    let mode: '422' | '401' | 'network' = '422';
    setToken(currentUser.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: currentUser })),
      http.put('http://api.test/api/user', () => {
        if (mode === '422') {
          return HttpResponse.json({ errors: { email: ['has already been taken'] } }, { status: 422 });
        }
        if (mode === '401') {
          return HttpResponse.json({ errors: { token: ['is invalid'] } }, { status: 401 });
        }
        return HttpResponse.error();
      }),
    );

    renderSettingsRoute();

    await screen.findByPlaceholderText('Email');
    await user.click(screen.getByRole('button', { name: 'Update Settings' }));
    expect(await screen.findByText('email has already been taken')).toBeInTheDocument();

    mode = '401';
    await user.click(screen.getByRole('button', { name: 'Update Settings' }));
    expect(await screen.findByText('token is invalid')).toBeInTheDocument();

    mode = 'network';
    await user.click(screen.getByRole('button', { name: 'Update Settings' }));
    expect(await screen.findByText(/Unable to connect/i)).toBeInTheDocument();
  });

  it('clears token and query cache and redirects to / on logout', async () => {
    const user = userEvent.setup();
    setToken(currentUser.token);
    queryClient.setQueryData(['private-feed'], { articles: [] });
    mswServer.use(http.get('http://api.test/api/user', () => HttpResponse.json({ user: currentUser })));

    renderSettingsRoute();

    await user.click(await screen.findByRole('button', { name: 'Or click here to logout.' }));

    expect(await screen.findByText('Home destination')).toBeInTheDocument();
    expect(getToken()).toBeNull();
    expect(queryClient.getQueryData(['private-feed'])).toBeUndefined();
  });
});
