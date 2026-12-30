import { redirect } from 'react-router';
import { clearToken } from '~shared/api/auth-storage';
import { queryClient } from '~shared/api/queryClient';

export async function userLogoutAction() {
  clearToken();
  queryClient.clear();

  return redirect('/login');
}

export type UserLogoutActionData = typeof userLogoutAction;
