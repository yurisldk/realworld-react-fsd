import { isRouteErrorResponse } from 'react-router';
import { isApiTransportError } from '~shared/api/handleApiError';

export function getErrorMessage(error: unknown, fallbackMessage: string) {
  if (isRouteErrorResponse(error)) {
    if (typeof error.data === 'string' && error.data.length > 0) {
      return error.data;
    }

    return `${error.status} ${error.statusText}`.trim();
  }

  if (isApiTransportError(error)) {
    const errors = error.info?.errors;
    if (errors && typeof errors === 'object') {
      const messages = Object.entries(errors).flatMap(([field, fieldErrors]) =>
        Array.isArray(fieldErrors)
          ? fieldErrors.map((message) => (field === 'body' ? message : `${field} ${message}`))
          : [],
      );
      if (messages.length > 0) {
        return messages.join(', ');
      }
    }

    if (error.status) {
      return `Request failed (${error.status})`;
    }
  }

  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }

  return fallbackMessage;
}
