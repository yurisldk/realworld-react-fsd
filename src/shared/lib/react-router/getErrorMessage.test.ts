import { describe, expect, it } from '@jest/globals';
import { getErrorMessage } from './getErrorMessage';

describe('getErrorMessage', () => {
  it('returns string data from a route error response', () => {
    const routeError = { status: 401, statusText: 'Unauthorized', data: 'Token expired', internal: false };

    expect(getErrorMessage(routeError, 'Fallback')).toBe('Token expired');
  });

  it('falls back to status and statusText when route error data is empty', () => {
    const routeError = { status: 404, statusText: 'Not Found', data: '', internal: false };

    expect(getErrorMessage(routeError, 'Fallback')).toBe('404 Not Found');
  });

  it('extracts field errors or status from ApiTransportError', () => {
    const withErrors = Object.assign(new Error('Request failed'), {
      status: 404,
      info: { errors: { article: ['not found'] } },
    });
    const statusOnly = Object.assign(new Error('Request failed'), {
      status: 503,
      info: {},
    });

    expect(getErrorMessage(withErrors, 'Fallback')).toBe('article not found');
    expect(getErrorMessage(statusOnly, 'Fallback')).toBe('Request failed (503)');
  });

  it('returns Error.message when given an Error instance', () => {
    expect(getErrorMessage(new Error('Network down'), 'Fallback')).toBe('Network down');
  });

  it('returns fallbackMessage for unknown values or empty Error messages', () => {
    expect(getErrorMessage(new Error(''), 'Fallback')).toBe('Fallback');
    expect(getErrorMessage(null, 'Fallback')).toBe('Fallback');
  });
});
