import { createContext } from 'react-router';
import type { UserResponse } from '~shared/api/generated/schemas/userResponse.zod';

export type AuthStatus = 'guest' | 'authenticated' | 'unavailable';

export const userContext = createContext<UserResponse | null>(null);
export const authStatusContext = createContext<AuthStatus>('guest');
