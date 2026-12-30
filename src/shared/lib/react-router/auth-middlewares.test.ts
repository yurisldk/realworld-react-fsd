import { afterAll, afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals';
import { http, HttpResponse } from 'msw';
import { RouterContextProvider } from 'react-router';
import { clearToken, getToken, setToken } from '~shared/api/auth-storage';
import { getGetCurrentUserQueryKey } from '~shared/api/generated/fetch/user-and-authentication/user-and-authentication';
import { queryClient } from '~shared/api/queryClient';
import { mswServer } from '~shared/lib/test/msw-server';
import { loadUserMiddleware } from './loadUserMiddleware';
import { redirectIfAuthenticatedMiddleware } from './redirectIfAuthenticatedMiddleware';
import { requireAuthMiddleware } from './requireAuthMiddleware';
import { userContext } from './userContext';

function createMiddlewareArgs(context = new RouterContextProvider()) {
  const url = new URL('http://app.test/');

  return {
    request: new Request(url),
    url,
    params: {},
    context,
    pattern: '/',
    unstable_pattern: '/',
  };
}

describe('auth middlewares', () => {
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

  describe('loadUserMiddleware', () => {
    it('sets userContext to null and skips API request when no token is stored', async () => {
      const context = new RouterContextProvider();
      const next = jest.fn(async () => new Response(null));

      await loadUserMiddleware(createMiddlewareArgs(context), next);

      expect(context.get(userContext)).toBeNull();
      expect(next).toHaveBeenCalledTimes(1);
    });

    it('loads the current user into context and refreshes stored token when token is valid', async () => {
      setToken('initial-token');
      const context = new RouterContextProvider();
      const next = jest.fn(async () => new Response(null));
      mswServer.use(
        http.get('http://api.test/api/user', () =>
          HttpResponse.json({
            user: {
              email: 'alice@example.com',
              token: 'refreshed-token',
              username: 'alice',
              bio: 'Writer',
              image: 'https://example.com/avatar.png',
            },
          }),
        ),
      );

      await loadUserMiddleware(createMiddlewareArgs(context), next);

      expect(context.get(userContext)?.user.username).toBe('alice');
      expect(getToken()).toBe('refreshed-token');
      expect(next).toHaveBeenCalledTimes(1);
    });

    it('clears token and cache and continues as guest when /user responds with 401', async () => {
      setToken('expired-token');
      const context = new RouterContextProvider();
      const next = jest.fn(async () => new Response(null));
      mswServer.use(
        http.get('http://api.test/api/user', () =>
          HttpResponse.json({ errors: { body: ['Unauthorized'] } }, { status: 401 }),
        ),
      );

      await loadUserMiddleware(createMiddlewareArgs(context), next);

      expect(getToken()).toBeNull();
      expect(queryClient.getQueryData(getGetCurrentUserQueryKey())).toBeUndefined();
      expect(context.get(userContext)).toBeNull();
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('requireAuthMiddleware & redirectIfAuthenticatedMiddleware', () => {
    const authenticatedUser = {
      user: {
        email: 'alice@example.com',
        token: 'jwt',
        username: 'alice',
        bio: '',
        image: '',
      },
    };

    it('redirects unauthenticated users to /login in requireAuthMiddleware', async () => {
      const context = new RouterContextProvider();
      context.set(userContext, null);

      const response = await requireAuthMiddleware(createMiddlewareArgs(context), async () => new Response(null));

      expect(response).toBeInstanceOf(Response);
      expect((response as Response).status).toBe(302);
      expect((response as Response).headers.get('Location')).toBe('/login');
    });

    it('allows authenticated users through requireAuthMiddleware and redirects them from guest-only routes', async () => {
      const context = new RouterContextProvider();
      context.set(userContext, authenticatedUser);

      const authResult = await requireAuthMiddleware(createMiddlewareArgs(context), async () => new Response(null));
      const guestResult = await redirectIfAuthenticatedMiddleware(
        createMiddlewareArgs(context),
        async () => new Response(null),
      );

      expect(authResult).toBeUndefined();
      expect(guestResult).toBeInstanceOf(Response);
      expect((guestResult as Response).headers.get('Location')).toBe('/');
    });
  });
});
