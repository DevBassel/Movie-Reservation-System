import { apiClient } from "./client";

export type Credentials = { email: string; password: string };
export type Profile = {
  id: number;
  name: string;
  email: string;
  role: "admin" | "user";
};

export const authApi = {
  async login(credentials: Credentials) {
    const { data } = await apiClient.post<{ access_token: string }>("/auth/login", credentials);
    if (!data.access_token) throw new Error("The API returned no access token.");
    return data.access_token;
  },
};
