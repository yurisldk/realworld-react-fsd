import { redirect } from 'react-router';
import type { ActionFunctionArgs } from 'react-router';
import { setToken } from '~shared/api/auth-storage';
import {
  getGetCurrentUserQueryKey,
  updateCurrentUser,
} from '~shared/api/generated/fetch/user-and-authentication/user-and-authentication';
import { UpdateCurrentUserBody } from '~shared/api/generated/schemas/updateCurrentUserBody.zod';
import { handleApiError } from '~shared/api/handleApiError';
import { queryClient } from '~shared/api/queryClient';
import { validateSchema } from '~shared/api/validateSchema';

export async function userUpdateAction({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const rawFields = Object.fromEntries(formData);
  const username = typeof rawFields.username === 'string' ? rawFields.username.trim() : '';
  const email = typeof rawFields.email === 'string' ? rawFields.email.trim() : '';
  const rawPassword = typeof rawFields.password === 'string' ? rawFields.password : '';

  if (!username || !email) {
    return {
      ok: false as const,
      errors: {
        ...(!username ? { username: ["can't be blank"] } : {}),
        ...(!email ? { email: ["can't be blank"] } : {}),
      },
    };
  }

  const userPayload: Record<string, FormDataEntryValue> = {
    ...rawFields,
    username,
    email,
  };

  if (rawPassword.trim().length > 0) {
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
    return redirect(`/profile/${encodeURIComponent(response.data.user.username)}`);
  } catch (error) {
    return handleApiError(error);
  }
}

export type UserUpdateActionData = typeof userUpdateAction;
