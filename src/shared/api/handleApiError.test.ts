import { afterEach, describe, expect, it } from 'vitest';
import { getGetCurrentUserQueryKey } from '~shared/api/generated/fetch/user-and-authentication/user-and-authentication';
import type { ApiTransportError } from './auth-fetch';
import { clearToken, getToken, setToken } from './auth-storage';
import { clearSessionOnUnauthorized, handleApiError } from './handleApiError';
import { queryClient } from './queryClient';

function createTransportError(status: number, info?: unknown): ApiTransportError {
  const error = new Error('Request failed') as ApiTransportError;
  error.status = status;
  error.info = info;
  return error;
}

describe('handleApiError', () => {
  afterEach(() => {
    clearToken();
    queryClient.clear();
  });

  it('returns structured field errors inline for 400, 401, 403, 409, 422, and 500 responses', () => {
    expect(handleApiError(createTransportError(400, { errors: { body: ['Bad request'] } }))).toEqual({
      ok: false,
      errors: { body: ['Bad request'] },
    });
    expect(handleApiError(createTransportError(401, { errors: { credentials: ['invalid'] } }))).toEqual({
      ok: false,
      errors: { credentials: ['invalid'] },
    });
    expect(handleApiError(createTransportError(409, { errors: { username: ['has already been taken'] } }))).toEqual({
      ok: false,
      errors: { username: ['has already been taken'] },
    });
    expect(handleApiError(createTransportError(422, { errors: { title: ["can't be blank"] } }))).toEqual({
      ok: false,
      errors: { title: ["can't be blank"] },
    });
    expect(handleApiError(createTransportError(500, { errors: { body: ['Server crashed'] } }))).toEqual({
      ok: false,
      errors: { body: ['Server crashed'] },
    });
  });

  it('returns fallback inline errors when 401, 403, or 503 responses have no structured errors', () => {
    expect(handleApiError(createTransportError(401, {}))).toEqual({
      ok: false,
      errors: { body: ['Unauthorized. Please sign in again.'] },
    });
    expect(handleApiError(createTransportError(403, {}))).toEqual({
      ok: false,
      errors: { body: ['Request failed (403).'] },
    });
    expect(handleApiError(createTransportError(503, {}))).toEqual({
      ok: false,
      errors: { body: ['Request failed (503).'] },
    });
  });

  it('returns an inline connection error message on network TypeError failures', () => {
    const result = handleApiError(new TypeError('Failed to fetch'));

    expect(result).toEqual({
      ok: false,
      errors: { body: ['Unable to connect to the server. Please try again.'] },
    });
  });

  it('clears token and current user cache in clearSessionOnUnauthorized on 401 and rethrows', () => {
    setToken('stale-token');
    queryClient.setQueryData(getGetCurrentUserQueryKey(), {
      status: 200,
      headers: new Headers(),
      data: {
        user: {
          email: 'alice@example.com',
          token: 'stale-token',
          username: 'alice',
          bio: null,
          image: null,
        },
      },
    });
    const error = createTransportError(401);

    expect(() => clearSessionOnUnauthorized(error)).toThrow(error);
    expect(getToken()).toBeNull();
    expect(queryClient.getQueryData(getGetCurrentUserQueryKey())).toBeUndefined();
  });
});
