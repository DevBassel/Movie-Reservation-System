import {
  AxiosError,
  create,
  isAxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { API_URL, TOKEN_KEY, USER_EMAIL_KEY } from './constants';

export type ApiError = {
  message: string;
  statusCode: number;
  code?: string;
};

const getStoredValue = async (key: string): Promise<string | null> => {
  if (Platform.OS === 'web') {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
  }

  return SecureStore.getItemAsync(key);
};

const setStoredValue = async (key: string, value: string): Promise<void> => {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
    return;
  }

  await SecureStore.setItemAsync(key, value);
};

const removeStoredValue = async (key: string): Promise<void> => {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
    return;
  }

  await SecureStore.deleteItemAsync(key);
};

export const tokenStorage = {
  getAccessToken: () => getStoredValue(TOKEN_KEY),
  getEmail: () => getStoredValue(USER_EMAIL_KEY),
  setSession: async (accessToken: string, email?: string) => {
    await setStoredValue(TOKEN_KEY, accessToken);
    if (email) await setStoredValue(USER_EMAIL_KEY, email);
    else await removeStoredValue(USER_EMAIL_KEY);
  },
  setAccessToken: (accessToken: string) => setStoredValue(TOKEN_KEY, accessToken),
  clear: async () => {
    await Promise.all([removeStoredValue(TOKEN_KEY), removeStoredValue(USER_EMAIL_KEY)]);
  },
};

const AUTH_ENDPOINTS = ['auth/login', 'auth/register'];

const isAuthRequest = (url?: string): boolean =>
  !!url && AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint));

export const apiClient: AxiosInstance = create({
  baseURL: API_URL,
  timeout: 15_000,
  headers: {
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = await tokenStorage.getAccessToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status === 401 && !isAuthRequest(error.config?.url)) {
      await tokenStorage.clear();
    }

    return Promise.reject(error);
  },
);

const extractMessage = (error: AxiosError): string => {
  const data = error.response?.data as { message?: string | string[] } | undefined;

  if (!data?.message) {
    return `Request failed (${error.response?.status ?? 'network error'})`;
  }
  if (Array.isArray(data.message)) {
    return data.message.join(', ');
  }
  return data.message;
};

const extractCode = (error: AxiosError): string | undefined => {
  const data = error.response?.data as { code?: string } | undefined;
  return typeof data?.code === 'string' ? data.code : undefined;
};

export const toApiError = (error: unknown): ApiError => {
  if (isAxiosError(error)) {
    const code = extractCode(error);
    return {
      message: extractMessage(error),
      statusCode: error.response?.status ?? 0,
      ...(code ? { code } : {}),
    };
  }
  return {
    message: error instanceof Error ? error.message : 'Unknown error',
    statusCode: 0,
  };
};
