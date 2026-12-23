import { Platform } from 'react-native';

const fallbackApiUrl =
  Platform.OS === 'android' ? 'http://10.0.2.2:3000/api/v1' : 'http://localhost:3000/api/v1';

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

export const env = {
  apiUrl: (configuredApiUrl || fallbackApiUrl).replace(/\/+$/, ''),
} as const;

export const isApiUrlConfigured = Boolean(configuredApiUrl);
