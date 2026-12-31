import { afterEach, describe, expect, it, vi } from "vitest";
import { authApi, type Profile } from "@/api/auth.api";
import { apiClient, tokenStorage } from "@/api/client";
import { resetClientState } from "@/lib/client-reset";
import { authProvider } from "./auth";

vi.mock("@/lib/client-reset", () => ({ resetClientState: vi.fn() }));

const credentials = { email: "admin@example.test", password: "test-password" };
const admin: Profile = { id: 1, name: "Test Admin", email: credentials.email, role: "admin" };

function tokenFor(profile: Profile, exp = Math.floor(Date.now() / 1000) + 3600) {
  const payload = btoa(JSON.stringify({ ...profile, sub: String(profile.id), exp }));
  return `header.${payload}.signature`;
}

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe("admin access", () => {
  it("rejects a non-admin login without persisting its token", async () => {
    vi.spyOn(authApi, "login").mockResolvedValue(tokenFor({ ...admin, role: "user" }));

    const result = await authProvider.login(credentials);
    expect(result.success).toBe(false);
    expect(result.error?.message).toMatch(/administrator/);
    expect(tokenStorage.get()).toBeNull();
  });

  it("uses only the login POST across login and repeated auth checks", async () => {
    const token = tokenFor(admin);
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: { access_token: token } });
    const get = vi.spyOn(apiClient, "get").mockRejectedValue(new Error("Unexpected profile request"));
    expect(await authProvider.login(credentials)).toMatchObject({ success: true });
    expect(post).toHaveBeenCalledExactlyOnceWith("/auth/login", credentials);
    expect(tokenStorage.get()).toBe(token);
    expect(await authProvider.check()).toMatchObject({ authenticated: true });
    expect(await authProvider.check()).toMatchObject({ authenticated: true });
    expect(await authProvider.getIdentity?.()).toEqual({ ...admin, fullName: admin.name });
    expect(get).not.toHaveBeenCalled();
  });

  it("restores identity from storage without a network request", async () => {
    const get = vi.spyOn(apiClient, "get").mockRejectedValue(new Error("Unexpected profile request"));
    tokenStorage.set(tokenFor(admin));
    expect((await authProvider.check()).authenticated).toBe(true);
    expect(await authProvider.getIdentity?.()).toEqual({ ...admin, fullName: admin.name });
    expect(get).not.toHaveBeenCalled();
  });

  it.each(["invalid", tokenFor(admin, 1), tokenFor({ ...admin, role: "user" })])("discards unusable stored tokens", async (token) => {
    tokenStorage.set(token);
    expect(await authProvider.check()).toMatchObject({ authenticated: false, redirectTo: "/login" });
    expect(tokenStorage.get()).toBeNull();
    expect(await authProvider.getIdentity?.()).toBeNull();
  });

  it.each([401, 403])("requests logout on HTTP %i", async (statusCode) => {
    expect(await authProvider.onError({ statusCode })).toEqual({ logout: true });
  });

  it("keeps the session on temporary server errors", async () => {
    const error = { statusCode: 503 };
    expect(await authProvider.onError(error)).toEqual({ error });
  });

  it("clears identity and resets the client on logout", async () => {
    tokenStorage.set(tokenFor(admin));

    await authProvider.logout({});
    expect(tokenStorage.get()).toBeNull();
    expect(await authProvider.getIdentity?.()).toBeNull();
    expect(resetClientState).toHaveBeenCalledWith("/login");
  });

  it("cancels refetches triggered by logout before sending them", async () => {
    tokenStorage.set(tokenFor(admin));
    await authProvider.logout({});
    const adapter = vi.fn();
    await expect(apiClient.get("/users", { adapter })).rejects.toMatchObject({ code: "ERR_CANCELED" });
    expect(adapter).not.toHaveBeenCalled();
  });
});
