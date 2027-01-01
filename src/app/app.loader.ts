import type { LoaderFunctionArgs } from 'react-router';
import { authStatusContext, userContext } from '~shared/lib/react-router/userContext';

export async function appLoader({ context }: LoaderFunctionArgs) {
  return {
    userData: context.get(userContext),
    authStatus: context.get(authStatusContext),
  };
}

export type AppLoaderData = Awaited<ReturnType<typeof appLoader>>;
