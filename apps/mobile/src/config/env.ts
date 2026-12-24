import { Platform } from 'react-native';

const fallbackApiUrl =
  Platform.OS === 'android' ? 'http://10.0.2.2:3000/api/v1' : 'http://localhost:3000/api/v1';

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const configuredStripePk = process.env.EXPO_PUBLIC_STRIPE_PK?.trim();

export const env = {
  apiUrl: (configuredApiUrl || fallbackApiUrl).replace(/\/+$/, ''),
  stripePk: configuredStripePk ?? '',
} as const;

export const isApiUrlConfigured = Boolean(configuredApiUrl);
