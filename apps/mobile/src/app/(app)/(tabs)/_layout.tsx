import { Tabs } from 'expo-router';
import {
  Clapperboard,
  House,
  LogIn,
  Ticket,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import { useUniwind } from 'uniwind';

import { Icon } from '@/components/ui/icon';
import { useAuth } from '@/hooks/use-auth';
import { THEME } from '@/lib/theme';

function tabIcon(IconComponent: LucideIcon) {
  return function TabIcon({ focused, size }: { focused: boolean; size: number }) {
    return (
      <Icon
        as={IconComponent}
        size={size}
        className={focused ? 'text-primary' : 'text-muted-foreground'}
      />
    );
  };
}

export default function TabsLayout() {
  const { isAuthenticated } = useAuth();
  const { theme } = useUniwind();
  const colors = THEME[theme === 'dark' ? 'dark' : 'light'];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        sceneStyle: { backgroundColor: colors.background },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: tabIcon(House),
        }}
      />
      <Tabs.Screen
        name="join"
        options={{
          title: 'Join',
          tabBarIcon: tabIcon(LogIn),
          href: isAuthenticated ? null : '/sign-in',
        }}
      />
      <Tabs.Screen name="sign-in" options={{ href: null }} />
      <Tabs.Screen name="sign-up" options={{ href: null }} />
      <Tabs.Screen
        name="movies"
        options={{
          title: 'Movies',
          tabBarIcon: tabIcon(Clapperboard),
          href: isAuthenticated ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="tickets"
        options={{
          title: 'Tickets',
          tabBarIcon: tabIcon(Ticket),
          href: isAuthenticated ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: tabIcon(UserRound),
          href: isAuthenticated ? undefined : null,
        }}
      />
    </Tabs>
  );
}
