import {
  AxiosError,
  create,
  isAxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';

import { API_URL } from './constants';
import { tokenStorage } from './storage';

export type ApiError = {
  message: string;
  statusCode: number;
  code?: string;
};

export type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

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
  console.log('API Request:', config.method, config.url, config.data, config.params);
  const token = await tokenStorage.getAccessToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.status, response.config.url, response.data);
    return response;
  },
  async (error: AxiosError) => {
    if (error.response?.status === 401 && !isAuthRequest(error.config?.url)) {
      await tokenStorage.clear();
      unauthorizedHandler?.();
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
