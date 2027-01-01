import { http, HttpResponse } from 'msw';
import { RouterContextProvider } from 'react-router';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { clearToken, getToken, setToken } from '~shared/api/auth-storage';
import { getGetCurrentUserQueryKey } from '~shared/api/generated/fetch/user-and-authentication/user-and-authentication';
import { queryClient } from '~shared/api/queryClient';
import { mswServer } from '~shared/lib/test/msw-server';
import { loadUserMiddleware } from './loadUserMiddleware';
import { redirectIfAuthenticatedMiddleware } from './redirectIfAuthenticatedMiddleware';
import { requireAuthMiddleware } from './requireAuthMiddleware';
import { authStatusContext, userContext } from './userContext';

function createMiddlewareArgs(context = new RouterContextProvider()) {
  const url = new URL('http://app.test/');

  return {
    request: new Request(url),
    url,
    params: {},
    context,
    pattern: '/',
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
    it('sets userContext to null and authStatus to guest when no token is stored', async () => {
      const context = new RouterContextProvider();
      const next = vi.fn(async () => new Response(null));

      await loadUserMiddleware(createMiddlewareArgs(context), next);

      expect(context.get(userContext)).toBeNull();
      expect(context.get(authStatusContext)).toBe('guest');
      expect(next).toHaveBeenCalledTimes(1);
    });

    it('loads the current user into context and refreshes stored token when token is valid', async () => {
      setToken('initial-token');
      const context = new RouterContextProvider();
      const next = vi.fn(async () => new Response(null));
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
      expect(context.get(authStatusContext)).toBe('authenticated');
      expect(getToken()).toBe('refreshed-token');
      expect(next).toHaveBeenCalledTimes(1);
    });

    it.each([400, 401, 403, 404])(
      'clears token and cache and continues as guest when /user responds with %d',
      async (status) => {
        setToken('expired-token');
        const context = new RouterContextProvider();
        const next = vi.fn(async () => new Response(null));
        mswServer.use(
          http.get('http://api.test/api/user', () =>
            HttpResponse.json({ errors: { token: ['is invalid'] } }, { status }),
          ),
        );

        await loadUserMiddleware(createMiddlewareArgs(context), next);

        expect(getToken()).toBeNull();
        expect(queryClient.getQueryData(getGetCurrentUserQueryKey())).toBeUndefined();
        expect(context.get(userContext)).toBeNull();
        expect(context.get(authStatusContext)).toBe('guest');
        expect(next).toHaveBeenCalledTimes(1);
      },
    );

    it('preserves token and marks session unavailable without throwing on 500 error', async () => {
      setToken('valid-token');
      const context = new RouterContextProvider();
      const next = vi.fn(async () => new Response(null));
      mswServer.use(
        http.get('http://api.test/api/user', () =>
          HttpResponse.json({ errors: { body: ['Server error'] } }, { status: 500 }),
        ),
      );

      await loadUserMiddleware(createMiddlewareArgs(context), next);

      expect(getToken()).toBe('valid-token');
      expect(context.get(userContext)).toBeNull();
      expect(context.get(authStatusContext)).toBe('unavailable');
      expect(next).toHaveBeenCalledTimes(1);
    });

    it('preserves token and marks session unavailable on network failure, malformed JSON, or incomplete payload', async () => {
      setToken('valid-token');
      const next = vi.fn(async () => new Response(null));

      mswServer.use(http.get('http://api.test/api/user', () => HttpResponse.error()));
      const networkContext = new RouterContextProvider();
      await loadUserMiddleware(createMiddlewareArgs(networkContext), next);
      expect(getToken()).toBe('valid-token');
      expect(networkContext.get(authStatusContext)).toBe('unavailable');

      mswServer.use(
        http.get(
          'http://api.test/api/user',
          () => new HttpResponse('{broken', { status: 200, headers: { 'content-type': 'application/json' } }),
        ),
      );
      const badJsonContext = new RouterContextProvider();
      await loadUserMiddleware(createMiddlewareArgs(badJsonContext), next);
      expect(getToken()).toBe('valid-token');
      expect(badJsonContext.get(authStatusContext)).toBe('unavailable');

      mswServer.use(http.get('http://api.test/api/user', () => HttpResponse.json({ user: { email: 'a@b.com' } })));
      const incompleteContext = new RouterContextProvider();
      await loadUserMiddleware(createMiddlewareArgs(incompleteContext), next);
      expect(getToken()).toBe('valid-token');
      expect(incompleteContext.get(authStatusContext)).toBe('unavailable');
      expect(next).toHaveBeenCalledTimes(3);
    });
  });

  describe('requireAuthMiddleware & redirectIfAuthenticatedMiddleware', () => {
    const authenticatedUser = {
      user: {
        email: 'alice@example.com',
        token: 'jwt',
        username: 'alice',
        bio: null,
        image: null,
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
