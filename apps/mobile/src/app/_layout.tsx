import '../global.css';

import { PortalHost } from '@rn-primitives/portal';
import { Stack } from 'expo-router';
import { ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-reanimated';
import { useUniwind } from 'uniwind';

import { useAuth } from '@/hooks/use-auth';
import { NAV_THEME } from '@/lib/theme';
import { AuthProvider } from '@/providers/auth-provider';

export { ErrorBoundary } from 'expo-router';

function RootNavigator() {
  const { isAuthenticated, isLoading } = useAuth();
  const { theme } = useUniwind();
  const colorScheme = theme === 'dark' ? 'dark' : 'light';
  const navigationTheme = NAV_THEME[colorScheme];

  if (isLoading) {
    return (
      <View className="bg-background flex-1 items-center justify-center">
        <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={navigationTheme.colors.primary} />
      </View>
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
        <Stack.Protected guard={isAuthenticated} redirectTo="/sign-in">
          <Stack.Screen name="(app)" />
        </Stack.Protected>

        <Stack.Protected guard={!isAuthenticated} redirectTo="/">
          <Stack.Screen name="sign-in" />
          <Stack.Screen name="sign-up" />
        </Stack.Protected>

        <Stack.Screen name="+not-found" options={{ headerShown: true, title: 'Not found' }} />
      </Stack>
      <PortalHost />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
