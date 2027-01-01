import type { ActionResult, ErrorFields } from '~shared/api/action-result';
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

function hasStructuredErrors(errors: unknown): errors is ErrorFields {
  return (
    Boolean(errors) &&
    typeof errors === 'object' &&
    Object.values(errors as Record<string, unknown>).some(
      (messages) => Array.isArray(messages) && messages.some((message) => typeof message === 'string'),
    )
  );
}

export function handleApiError<TSuccess extends object = Record<string, never>>(
  error: unknown,
): ActionResult<TSuccess> {
  if (isApiTransportError(error)) {
    const { status } = error;

    if (hasStructuredErrors(error.info?.errors)) {
      return {
        ok: false,
        errors: error.info.errors,
      };
    }

    if (status === 401) {
      return {
        ok: false,
        errors: { body: ['Unauthorized. Please sign in again.'] },
      };
    }

    return {
      ok: false,
      errors: { body: [status ? `Request failed (${status}).` : 'Something went wrong.'] },
    };
  }

  if (error instanceof TypeError) {
    return {
      ok: false,
      errors: { body: ['Unable to connect to the server. Please try again.'] },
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

export function handleInlineActionError<TSuccess extends object = Record<string, never>>(
  error: unknown,
): ActionResult<TSuccess> {
  return handleApiError<TSuccess>(error);
}
