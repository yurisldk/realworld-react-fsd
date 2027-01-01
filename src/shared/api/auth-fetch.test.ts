import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { mswServer } from '~shared/lib/test/msw-server';
import { apiFetch } from './auth-fetch';
import { clearToken, setToken } from './auth-storage';

describe('apiFetch', () => {
  beforeAll(() => {
    mswServer.listen({ onUnhandledRequest: 'error' });
  });

  afterEach(() => {
    mswServer.resetHandlers();
    clearToken();
  });

  afterAll(() => {
    mswServer.close();
  });

  it('rewrites request host to __API_URL__, stores token under jwtToken, and attaches Authorization header', async () => {
    let observedAuthHeader: string | null = null;
    setToken('jwt-token-123');
    mswServer.use(
      http.get('http://api.test/api/tags', ({ request }) => {
        observedAuthHeader = request.headers.get('authorization');
        return HttpResponse.json({ tags: ['react'] });
      }),
    );

    const response = await apiFetch<{ data: { tags: string[] }; status: number }>('http://localhost:3000/api/tags');

    expect(window.localStorage.getItem('jwtToken')).toBe('jwt-token-123');
    expect(observedAuthHeader).toBe('Token jwt-token-123');
    expect(response.status).toBe(200);
    expect(response.data).toEqual({ tags: ['react'] });
  });

  it('returns null data for 204 bodyless DELETE responses without Authorization header when logged out', async () => {
    let observedAuthHeader: string | null = 'unexpected';
    mswServer.use(
      http.delete('http://api.test/api/articles/demo', ({ request }) => {
        observedAuthHeader = request.headers.get('authorization');
        return new HttpResponse(null, { status: 204 });
      }),
    );

    const response = await apiFetch<{ data: null; status: number }>('http://localhost:3000/api/articles/demo', {
      method: 'DELETE',
    });

    expect(observedAuthHeader).toBeNull();
    expect(response.status).toBe(204);
    expect(response.data).toBeNull();
  });

  it('throws ApiTransportError with status and parsed error body on non-2xx responses', async () => {
    mswServer.use(
      http.post('http://api.test/api/users/login', () =>
        HttpResponse.json({ errors: { credentials: ['invalid'] } }, { status: 401 }),
      ),
    );

    await expect(apiFetch('http://localhost:3000/api/users/login', { method: 'POST' })).rejects.toMatchObject({
      message: 'Request failed',
      status: 401,
      info: { errors: { credentials: ['invalid'] } },
    });
  });

  it('throws a parse error when a 200 JSON response contains malformed JSON', async () => {
    mswServer.use(
      http.get(
        'http://api.test/api/articles',
        () => new HttpResponse('{not-valid-json', { status: 200, headers: { 'content-type': 'application/json' } }),
      ),
    );

    await expect(apiFetch('http://localhost:3000/api/articles')).rejects.toThrow('Invalid JSON response from server.');
  });

  it('throws an empty-response error when a GET endpoint returns 204 or empty body', async () => {
    mswServer.use(http.get('http://api.test/api/articles', () => new HttpResponse(null, { status: 204 })));

    await expect(apiFetch('http://localhost:3000/api/articles')).rejects.toThrow(
      'Unexpected empty response from server.',
    );

    mswServer.use(
      http.get(
        'http://api.test/api/articles',
        () => new HttpResponse('null', { status: 200, headers: { 'content-type': 'application/json' } }),
      ),
    );

    await expect(apiFetch('http://localhost:3000/api/articles')).rejects.toThrow(
      'Unexpected empty response from server.',
    );
  });

  it('preserves ApiTransportError status when an error response has malformed JSON', async () => {
    mswServer.use(
      http.get(
        'http://api.test/api/articles',
        () => new HttpResponse('{broken', { status: 500, headers: { 'content-type': 'application/json' } }),
      ),
    );

    await expect(apiFetch('http://localhost:3000/api/articles')).rejects.toMatchObject({
      message: 'Request failed',
      status: 500,
      info: {},
    });
  });
});
