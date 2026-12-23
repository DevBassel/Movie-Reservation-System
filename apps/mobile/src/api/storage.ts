import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { AuthUser } from '@/types/auth';

import { TOKEN_KEY, USER_EMAIL_KEY } from './constants';

let cachedToken: string | null = null;
let tokenHydrated = false;

async function getItem(key: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
    }
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function removeItem(key: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Ignore cleanup errors.
  }
}

export const tokenStorage = {
  getAccessToken: async (): Promise<string | null> => {
    if (tokenHydrated) return cachedToken;
    cachedToken = await getItem(TOKEN_KEY);
    tokenHydrated = true;
    return cachedToken;
  },

  getEmail: () => getItem(USER_EMAIL_KEY),

  getUser: async (): Promise<AuthUser | null> => {
    const email = await getItem(USER_EMAIL_KEY);
    return email ? { email } : null;
  },

  setSession: async (accessToken: string, email?: string): Promise<void> => {
    cachedToken = accessToken;
    tokenHydrated = true;
    if (email) await setItem(USER_EMAIL_KEY, email);
    else await removeItem(USER_EMAIL_KEY);
    await setItem(TOKEN_KEY, accessToken);
  },

  setAccessToken: async (accessToken: string): Promise<void> => {
    cachedToken = accessToken;
    tokenHydrated = true;
    await setItem(TOKEN_KEY, accessToken);
  },

  clear: async (): Promise<void> => {
    cachedToken = null;
    tokenHydrated = true;
    await Promise.all([removeItem(TOKEN_KEY), removeItem(USER_EMAIL_KEY)]);
  },
};
