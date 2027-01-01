import { afterAll, afterEach, beforeAll, describe, expect, it } from '@jest/globals';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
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
  image: 'https://example.com/alice.png',
};

function renderSettingsRoute() {
  const router = createMemoryRouter(
    [
      {
        middleware: [loadUserMiddleware],
        children: [
          { path: '/login', element: <div>Login destination</div> },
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

  return render(<RouterProvider router={router} />);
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

  it('loads current user with null bio and omits empty password when updating settings', async () => {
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

    renderSettingsRoute();

    const bioInput = await screen.findByPlaceholderText('Short bio about you');
    expect(bioInput).toHaveValue('');
    expect(screen.getByPlaceholderText('Username')).toHaveValue('alice');

    await user.type(bioInput, 'Updated bio');
    await user.click(screen.getByRole('button', { name: 'Update Settings' }));

    await waitFor(() => {
      expect(getToken()).toBe('refreshed-jwt');
      expect(screen.getByRole('button', { name: 'Update Settings' })).toBeEnabled();
    });
    expect(capturedBody).toEqual({
      user: {
        image: 'https://example.com/alice.png',
        username: 'alice',
        bio: 'Updated bio',
        email: 'alice@example.com',
      },
    });
  });

  it('sends new password when provided and clears the password input after success', async () => {
    const user = userEvent.setup();
    let capturedBody: unknown = null;

    setToken(currentUser.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: currentUser })),
      http.put('http://api.test/api/user', async ({ request }) => {
        capturedBody = await request.json();
        return HttpResponse.json({ user: currentUser });
      }),
    );

    renderSettingsRoute();

    const passwordInput = await screen.findByPlaceholderText('New Password');
    await user.type(passwordInput, ' new-secret ');
    await user.click(screen.getByRole('button', { name: 'Update Settings' }));

    await waitFor(() => {
      expect(screen.getByPlaceholderText('New Password')).toHaveValue('');
    });
    expect(capturedBody).toMatchObject({
      user: { password: 'new-secret' },
    });
  });

  it('displays 422 validation errors from the server', async () => {
    const user = userEvent.setup();
    setToken(currentUser.token);
    mswServer.use(
      http.get('http://api.test/api/user', () => HttpResponse.json({ user: currentUser })),
      http.put('http://api.test/api/user', () =>
        HttpResponse.json({ errors: { email: ['has already been taken'] } }, { status: 422 }),
      ),
    );

    renderSettingsRoute();

    await screen.findByPlaceholderText('Email');
    await user.click(screen.getByRole('button', { name: 'Update Settings' }));

    expect(await screen.findByText('email has already been taken')).toBeInTheDocument();
  });

  it('clears token and query cache and redirects to /login on logout', async () => {
    const user = userEvent.setup();
    setToken(currentUser.token);
    queryClient.setQueryData(['private-feed'], { articles: [] });
    mswServer.use(http.get('http://api.test/api/user', () => HttpResponse.json({ user: currentUser })));

    renderSettingsRoute();

    await user.click(await screen.findByRole('button', { name: 'Or click here to logout.' }));

    expect(await screen.findByText('Login destination')).toBeInTheDocument();
    expect(getToken()).toBeNull();
    expect(queryClient.getQueryData(['private-feed'])).toBeUndefined();
  });
});
