import type { MiddlewareFunction } from 'react-router';
import { clearToken, getToken, setToken } from '~shared/api/auth-storage';
import {
  getGetCurrentUserQueryOptions,
  getGetCurrentUserQueryKey,
} from '~shared/api/generated/fetch/user-and-authentication/user-and-authentication';
import type { UserResponse } from '~shared/api/generated/schemas/userResponse.zod';
import { isApiTransportError } from '~shared/api/handleApiError';
import { queryClient } from '~shared/api/queryClient';
import { authStatusContext, userContext } from './userContext';

function isValidUserResponse(data: unknown): data is UserResponse {
  if (!data || typeof data !== 'object' || !('user' in data)) {
    return false;
  }

  const { user } = data as { user?: unknown };
  if (!user || typeof user !== 'object') {
    return false;
  }

  const { token, username } = user as { token?: unknown; username?: unknown };
  return typeof token === 'string' && token.length > 0 && typeof username === 'string' && username.length > 0;
}

function isClientAuthError(error: unknown) {
  return isApiTransportError(error) && error.status !== undefined && error.status >= 400 && error.status < 500;
}

export const loadUserMiddleware: MiddlewareFunction = async ({ request, context }, next) => {
  const token = getToken();

  if (!token) {
    queryClient.removeQueries({ queryKey: getGetCurrentUserQueryKey() });
    context.set(userContext, null);
    context.set(authStatusContext, 'guest');
    return next();
  }

  try {
    const data = await queryClient
      .query(
        getGetCurrentUserQueryOptions({
          query: {
            staleTime: 60 * 1000,
            gcTime: 10 * 60 * 1000,
          },
          request: { signal: request.signal },
        }),
      )
      .then((response) => response.data);

    if (!isValidUserResponse(data)) {
      queryClient.removeQueries({ queryKey: getGetCurrentUserQueryKey() });
      context.set(userContext, null);
      context.set(authStatusContext, 'unavailable');
      return next();
    }

    setToken(data.user.token);
    context.set(userContext, data);
    context.set(authStatusContext, 'authenticated');
  } catch (error) {
    if (isClientAuthError(error)) {
      clearToken();
      queryClient.clear();
      context.set(userContext, null);
      context.set(authStatusContext, 'guest');
      return next();
    }

    queryClient.removeQueries({ queryKey: getGetCurrentUserQueryKey() });
    context.set(userContext, null);
    context.set(authStatusContext, 'unavailable');
    return next();
  }

  return next();
};
