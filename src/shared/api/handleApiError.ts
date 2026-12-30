import type { ActionResult } from '~shared/api/action-result';
import { isApiTransportError as isBaseApiTransportError } from '~shared/api/auth-fetch';
import type { ApiTransportError } from '~shared/api/auth-fetch';
import { clearToken } from '~shared/api/auth-storage';
import type { GenericErrorModel } from '~shared/api/generated/schemas/genericErrorModel.zod';
import { queryClient } from '~shared/api/queryClient';

export function isApiTransportError(error: unknown): error is ApiTransportError<GenericErrorModel> {
  return isBaseApiTransportError<GenericErrorModel>(error);
}

export function clearSessionOnUnauthorized(error: unknown): never {
  if (isApiTransportError(error) && error.status === 401) {
    clearToken();
    queryClient.clear();
  }

  throw error;
}

export function handleApiError<TSuccess extends object = Record<string, never>>(
  error: unknown,
): ActionResult<TSuccess> | never {
  if (isApiTransportError(error)) {
    const { status } = error;

    if (status === 401) {
      clearToken();
      queryClient.clear();
      throw new Response('Your token is invalid or expired. Please log in again.', { status });
    }

    if (status === 422 || status === 403) {
      return {
        ok: false,
        errors: error.info?.errors ?? { body: ['Something went wrong.'] },
      };
    }

    throw new Response(null, { status: status ?? 500 });
  }

  throw error;
}

export function handleInlineActionError<TSuccess extends object = Record<string, never>>(
  error: unknown,
): ActionResult<TSuccess> | never {
  if (isApiTransportError(error)) {
    const { status } = error;

    if (status === 401) {
      clearToken();
      queryClient.clear();
      throw new Response('Your token is invalid or expired. Please log in again.', { status });
    }

    if (error.info?.errors && Object.keys(error.info.errors).length > 0) {
      return {
        ok: false,
        errors: error.info.errors,
      };
    }

    return {
      ok: false,
      errors: { body: [status ? `Request failed (${status}).` : 'Something went wrong.'] },
    };
  }

  if (error instanceof Error && error.message.length > 0) {
    return {
      ok: false,
      errors: { body: [error.message] },
    };
  }

  return {
    ok: false,
    errors: { body: ['Something went wrong.'] },
  };
}
