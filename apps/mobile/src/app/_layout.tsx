import '../global.css';

import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import { ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { AppLoadingSkeleton } from '@/components/app-loading-skeleton';
import { env } from '@/config/env';
import { useAuth } from '@/hooks/use-auth';
import { getStripeModule } from '@/lib/stripe';
import { NAV_THEME } from '@/lib/theme';
import { applyThemePreference, loadThemePreference } from '@/lib/theme-preference';
import { AuthProvider } from '@/providers/auth-provider';

export { ErrorBoundary } from 'expo-router';

function RootNavigator() {
  const { isLoading } = useAuth();
  const { theme } = useUniwind();
  const [isThemeReady, setIsThemeReady] = useState(false);
  const colorScheme = theme === 'dark' ? 'dark' : 'light';
  const navigationTheme = NAV_THEME[colorScheme];

  useEffect(() => {
    let cancelled = false;

    const hydrateTheme = async () => {
      const preference = await loadThemePreference();
      if (cancelled) return;
      applyThemePreference(preference);
      setIsThemeReady(true);
    };

    void hydrateTheme();

    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading || !isThemeReady) {
    return (
      <>
        <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
        <AppLoadingSkeleton />
      </>
    );
  }

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: navigationTheme.colors.background },
        }}>
        <Stack.Screen name="(app)" />
        <Stack.Screen name="+not-found" options={{ headerShown: true, title: 'Not found' }} />
      </Stack>
      <PortalHost />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const StripeProvider = getStripeModule()?.StripeProvider;
  const content = (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );

  if (!StripeProvider || !env.stripePk) return content;

  return (
    <StripeProvider publishableKey={env.stripePk} urlScheme="moviereservation">
      {content}
    </StripeProvider>
  );
}
