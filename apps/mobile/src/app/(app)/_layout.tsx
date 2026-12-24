import { Stack } from 'expo-router';

import { useUniwind } from 'uniwind';

import { NAV_THEME } from '@/lib/theme';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function AppLayout() {
  const { theme } = useUniwind();
  const navigationTheme = NAV_THEME[theme === 'dark' ? 'dark' : 'light'];

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: navigationTheme.colors.background },
      }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="movie/[id]" />
      <Stack.Screen name="payment/[orderId]" />
    </Stack>
  );
}
