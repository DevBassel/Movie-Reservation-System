import { Redirect, useRouter } from 'expo-router';
import { LogOut, Moon, Smartphone, Sun, UserRound, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { useUniwind } from 'uniwind';

import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/hooks/use-auth';
import {
  applyThemePreference,
  saveThemePreference,
  type ThemePreference,
} from '@/lib/theme-preference';

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Smartphone },
];

export default function ProfileScreen() {
  const { user, logout, isAuthenticated } = useAuth();
  const { theme, hasAdaptiveThemes } = useUniwind();
  const router = useRouter();

  if (!isAuthenticated) {
    return <Redirect href="/" />;
  }

  const activeThemePreference: ThemePreference = hasAdaptiveThemes
    ? 'system'
    : theme === 'dark'
      ? 'dark'
      : 'light';

  const handleSignOut = async () => {
    await logout();
    router.replace('/');
  };

  const handleThemeChange = (preference: ThemePreference) => {
    applyThemePreference(preference);
    void saveThemePreference(preference);
  };

  return (
    <Screen>
      <View className="gap-1.5">
        <Text variant="h1" className="text-left">
          Profile
        </Text>
        <Text variant="muted" className="text-base">
          Manage your account, appearance, and session.
        </Text>
      </View>

      <Card className="gap-4 py-6">
        <CardHeader className="gap-1.5">
          <CardTitle className="text-xl">Appearance</CardTitle>
          <CardDescription>Choose light, dark, or match your device.</CardDescription>
        </CardHeader>
        <CardContent>
          <View className="flex-row gap-2" role="radiogroup" aria-label="Theme">
            {THEME_OPTIONS.map((option) => {
              const isActive = activeThemePreference === option.value;
              return (
                <Button
                  key={option.value}
                  variant={isActive ? 'default' : 'outline'}
                  size="sm"
                  className="flex-1"
                  role="radio"
                  aria-checked={isActive}
                  accessibilityLabel={`${option.label} theme`}
                  onPress={() => handleThemeChange(option.value)}>
                  <Icon as={option.icon} className="size-4" />
                  <Text>{option.label}</Text>
                </Button>
              );
            })}
          </View>
        </CardContent>
      </Card>

      <Card className="gap-4 py-6">
        <CardHeader className="gap-3">
          <View className="bg-secondary size-12 items-center justify-center rounded-full">
            <Icon as={UserRound} className="text-primary size-6" />
          </View>
          <CardTitle className="text-xl">Signed in as</CardTitle>
          <CardDescription>{user?.email ?? 'Movie Reservation member'}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onPress={() => void handleSignOut()}>
            <Icon as={LogOut} />
            <Text>Sign out</Text>
          </Button>
        </CardContent>
      </Card>
    </Screen>
  );
}
