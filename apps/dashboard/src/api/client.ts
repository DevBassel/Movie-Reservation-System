import axios from "axios";
import type { HttpError } from "@refinedev/core";

export const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1";
const tokenKey = "cinema-admin-access-token";

export const tokenStorage = {
  get: () => sessionStorage.getItem(tokenKey),
  set: (token: string) => sessionStorage.setItem(tokenKey, token),
  clear: () => sessionStorage.removeItem(tokenKey),
};

export const apiClient = axios.create({ baseURL: apiUrl, timeout: 15000 });

apiClient.interceptors.request.use((config) => {
  if (config.url === "/auth/login" || config.headers.Authorization) return config;
  // Refine invalidates active queries during logout, after the token is cleared.
  const token = tokenStorage.get();
  if (!token) throw new axios.CanceledError("No active dashboard session");
  config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(undefined, (error: unknown) => {
  if (axios.isCancel(error) || !axios.isAxiosError<{ message?: string | string[] }>(error)) throw error;
  const detail = error.response?.data?.message;
  const message = Array.isArray(detail) ? detail.join(". ") : detail;
  const apiError: HttpError = {
    statusCode: error.response?.status ?? 0,
    message: message || (error.response ? "Request failed" : "Could not reach the cinema API"),
  };
  throw apiError;
});
