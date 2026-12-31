import type { AuthProvider, HttpError } from "@refinedev/core";
import { jwtDecode, type JwtPayload } from "jwt-decode";
import { authApi, type Credentials, type Profile } from "@/api/auth.api";
import { tokenStorage } from "@/api/client";
import { resetClientState } from "@/lib/client-reset";

// Claims drive the UI only. Protected requests enforce the current database role.
function adminIdentity(token: string | null): Profile | null {
  if (!token) return null;
  try {
    const { id, name, email, role, exp } = jwtDecode<JwtPayload & Profile>(token);
    if (role !== "admin" || !Number.isInteger(id) || typeof name !== "string" ||
        typeof email !== "string" || typeof exp !== "number" || exp * 1000 <= Date.now()) {
      return null;
    }
    return { id, name, email, role };
  } catch {
    return null;
  }
}

export function accessDenied(error: unknown) {
  const status = (error as HttpError | undefined)?.statusCode;
  return status === 401 || status === 403;
}

export const authProvider: AuthProvider = {
  async login(credentials: Credentials) {
    tokenStorage.clear();
    try {
      const token = await authApi.login(credentials);
      if (!adminIdentity(token)) throw new Error("An administrator account is required.");
      tokenStorage.set(token);
      // The login route redirects after Refine invalidates the auth check.
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: {
          name: "Sign-in failed",
          message: (error as HttpError)?.message || "Please try again.",
        },
      };
    }
  },

  async check() {
    if (adminIdentity(tokenStorage.get())) return { authenticated: true };
    tokenStorage.clear();
    return { authenticated: false, redirectTo: "/login" };
  },

  async getIdentity() {
    const identity = adminIdentity(tokenStorage.get());
    return identity && { ...identity, fullName: identity.name };
  },

  async logout() {
    tokenStorage.clear();
    resetClientState("/login");
    return { success: true };
  },

  async onError(error) {
    return accessDenied(error) ? { logout: true } : { error };
  },
};
