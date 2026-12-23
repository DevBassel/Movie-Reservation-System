import { createContext } from 'react';

import type { LoginPayload, RegisterPayload } from '@/api/auth.api';
import type { AuthUser } from '@/types/auth';

export type RegisterResult = {
  signedIn: boolean;
};

export type AuthContextValue = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<RegisterResult>;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
