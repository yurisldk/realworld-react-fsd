import { redirect } from 'react-router';
import type { ActionFunctionArgs, RouterContextProvider } from 'react-router';
import { setToken } from '~shared/api/auth-storage';
import {
  createUser,
  getGetCurrentUserQueryKey,
} from '~shared/api/generated/fetch/user-and-authentication/user-and-authentication';
import { CreateUserBody } from '~shared/api/generated/schemas/createUserBody.zod';
import { handleApiError } from '~shared/api/handleApiError';
import { queryClient } from '~shared/api/queryClient';
import { validateSchema } from '~shared/api/validateSchema';

export async function userRegisterAction({ request }: ActionFunctionArgs<RouterContextProvider>) {
  const formData = await request.formData();
  const rawFields = Object.fromEntries(formData);
  const username = typeof rawFields.username === 'string' ? rawFields.username.trim() : '';
  const email = typeof rawFields.email === 'string' ? rawFields.email.trim() : '';
  const password = typeof rawFields.password === 'string' ? rawFields.password.trim() : '';

  if (!username || !email || !password) {
    return {
      ok: false as const,
      errors: {
        ...(!username ? { username: ["can't be blank"] } : {}),
        ...(!email ? { email: ["can't be blank"] } : {}),
        ...(!password ? { password: ["can't be blank"] } : {}),
      },
    };
  }

  const validation = validateSchema(CreateUserBody, { user: { username, email, password } });

  if (!validation.ok) {
    return validation;
  }

  try {
    const response = await createUser(validation.data, { signal: request.signal });
    setToken(response.data.user.token);
    queryClient.setQueryData(getGetCurrentUserQueryKey(), { ...response, status: 200 });
    return redirect('/settings');
  } catch (error) {
    return handleApiError(error);
  }
}

export type UserRegisterActionData = typeof userRegisterAction;
