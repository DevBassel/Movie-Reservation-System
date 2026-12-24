import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { Uniwind } from 'uniwind';

export type ThemePreference = 'system' | 'light' | 'dark';

const THEME_PREFERENCE_KEY = 'movie-reservation-theme-preference';

function isThemePreference(value: string | null): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export async function loadThemePreference(): Promise<ThemePreference> {
  try {
    const value =
      Platform.OS === 'web'
        ? typeof localStorage === 'undefined'
          ? null
          : localStorage.getItem(THEME_PREFERENCE_KEY)
        : await SecureStore.getItemAsync(THEME_PREFERENCE_KEY);

    return isThemePreference(value) ? value : 'system';
  } catch {
    return 'system';
  }
}

export async function saveThemePreference(preference: ThemePreference): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(THEME_PREFERENCE_KEY, preference);
      }
      return;
    }
    await SecureStore.setItemAsync(THEME_PREFERENCE_KEY, preference);
  } catch {
    // Ignore persistence errors; the in-memory theme still applies.
  }
}

export function applyThemePreference(preference: ThemePreference): void {
  Uniwind.setTheme(preference);
}
