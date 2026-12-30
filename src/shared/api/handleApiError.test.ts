import { afterEach, describe, expect, it } from '@jest/globals';
import { getGetCurrentUserQueryKey } from '~shared/api/generated/fetch/user-and-authentication/user-and-authentication';
import type { ApiTransportError } from './auth-fetch';
import { clearToken, getToken, setToken } from './auth-storage';
import { handleApiError } from './handleApiError';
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

  it('clears token and current user cache and throws a 401 Response on unauthorized errors', () => {
    setToken('stale-token');
    queryClient.setQueryData(getGetCurrentUserQueryKey(), {
      status: 200,
      headers: new Headers(),
      data: {
        user: {
          email: 'alice@example.com',
          token: 'stale-token',
          username: 'alice',
          bio: '',
          image: '',
        },
      },
    });

    let thrown: unknown;
    try {
      handleApiError(createTransportError(401));
    } catch (error) {
      thrown = error;
    }

    expect(getToken()).toBeNull();
    expect(queryClient.getQueryData(getGetCurrentUserQueryKey())).toBeUndefined();
    expect(thrown).toBeInstanceOf(Response);
    expect((thrown as Response).status).toBe(401);
  });

  it('returns structured field errors for 422 and 403 responses', () => {
    const validationResult = handleApiError(createTransportError(422, { errors: { title: ['cannot be blank'] } }));
    const forbiddenFallback = handleApiError(createTransportError(403, {}));

    expect(validationResult).toEqual({
      ok: false,
      errors: { title: ['cannot be blank'] },
    });
    expect(forbiddenFallback).toEqual({
      ok: false,
      errors: { body: ['Something went wrong.'] },
    });
  });

  it('throws a Response with the transport status for server errors and rethrows non-transport errors', () => {
    let thrownServerError: unknown;
    try {
      handleApiError(createTransportError(503));
    } catch (error) {
      thrownServerError = error;
    }

    expect(thrownServerError).toBeInstanceOf(Response);
    expect((thrownServerError as Response).status).toBe(503);

    const unexpected = new TypeError('Failed to fetch');
    expect(() => handleApiError(unexpected)).toThrow(unexpected);
  });
});
