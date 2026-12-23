import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { authApi, type LoginPayload, type RegisterPayload } from '@/api/auth.api';
import { setUnauthorizedHandler } from '@/api/client';
import { tokenStorage } from '@/api/storage';
import { AuthContext, type AuthContextValue, type RegisterResult } from '@/providers/auth-context';
import type { AuthUser } from '@/types/auth';

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
    });

    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      try {
        const token = await tokenStorage.getAccessToken();
        if (!token) {
          if (!cancelled) setUser(null);
          return;
        }

        const cachedUser = await tokenStorage.getUser();
        if (cancelled) return;

        if (!cachedUser) {
          await tokenStorage.clear();
          if (!cancelled) setUser(null);
          return;
        }

        setUser(cachedUser);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void hydrate();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<AuthUser> => {
    const { access_token: accessToken } = await authApi.login(payload);
    await tokenStorage.setSession(accessToken, payload.email);
    const authUser: AuthUser = { email: payload.email };
    setUser(authUser);
    return authUser;
  }, []);

  const register = useCallback(
    async (payload: RegisterPayload): Promise<RegisterResult> => {
      await authApi.register(payload);

      try {
        await login({ email: payload.email, password: payload.password });
        return { signedIn: true };
      } catch {
        return { signedIn: false };
      }
    },
    [login],
  );

  const logout = useCallback(async (): Promise<void> => {
    await tokenStorage.clear();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
