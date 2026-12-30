import type { ActionFunctionArgs, RouterContextProvider } from 'react-router';
import { setToken } from '~shared/api/auth-storage';
import {
  getGetCurrentUserQueryKey,
  updateCurrentUser,
} from '~shared/api/generated/fetch/user-and-authentication/user-and-authentication';
import { UpdateCurrentUserBody } from '~shared/api/generated/schemas/updateCurrentUserBody.zod';
import { handleApiError } from '~shared/api/handleApiError';
import { queryClient } from '~shared/api/queryClient';
import { validateSchema } from '~shared/api/validateSchema';

function createResetKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function userUpdateAction({ request }: ActionFunctionArgs<RouterContextProvider>) {
  const formData = await request.formData();
  const rawFields = Object.fromEntries(formData);
  const rawPassword = typeof rawFields.password === 'string' ? rawFields.password.trim() : '';

  const userPayload: Record<string, FormDataEntryValue> = {
    ...rawFields,
  };

  if (typeof userPayload.username === 'string') {
    userPayload.username = userPayload.username.trim();
  }

  if (typeof userPayload.email === 'string') {
    userPayload.email = userPayload.email.trim();
  }

  if (rawPassword) {
    userPayload.password = rawPassword;
  } else {
    delete userPayload.password;
  }

  const validation = validateSchema(UpdateCurrentUserBody, { user: userPayload });

  if (!validation.ok) {
    return validation;
  }

  try {
    const response = await updateCurrentUser(validation.data, { signal: request.signal });
    setToken(response.data.user.token);
    queryClient.setQueryData(getGetCurrentUserQueryKey(), response);
    return { ok: true as const, resetKey: createResetKey() };
  } catch (error) {
    return handleApiError(error);
  }
}

export type UserUpdateActionData = typeof userUpdateAction;
