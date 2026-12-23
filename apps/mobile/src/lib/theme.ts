import { DarkTheme, DefaultTheme, type Theme } from 'expo-router/react-navigation';

export const THEME = {
  light: {
    background: '#F5F5F8',
    foreground: '#15151B',
    card: '#FFFFFF',
    primary: '#C81E3A',
    primaryForeground: '#FFFFFF',
    secondary: '#ECEBF3',
    muted: '#ECEBF3',
    mutedForeground: '#676774',
    destructive: '#B91C1C',
    border: '#E1E1E8',
  },
  dark: {
    background: '#0C0C11',
    foreground: '#F4F4F7',
    card: '#16161D',
    primary: '#FF6B7A',
    primaryForeground: '#1B060A',
    secondary: '#1F1F29',
    muted: '#1F1F29',
    mutedForeground: '#A4A4B2',
    destructive: '#F87171',
    border: '#2B2B37',
  },
} as const;

export const NAV_THEME: Record<'light' | 'dark', Theme> = {
  light: {
    ...DefaultTheme,
    colors: {
      background: THEME.light.background,
      border: THEME.light.border,
      card: THEME.light.card,
      notification: THEME.light.destructive,
      primary: THEME.light.primary,
      text: THEME.light.foreground,
    },
  },
  dark: {
    ...DarkTheme,
    colors: {
      background: THEME.dark.background,
      border: THEME.dark.border,
      card: THEME.dark.card,
      notification: THEME.dark.destructive,
      primary: THEME.dark.primary,
      text: THEME.dark.foreground,
    },
  },
};
