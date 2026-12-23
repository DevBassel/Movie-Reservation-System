import { Tabs } from 'expo-router';
import { Clapperboard, House, Ticket, UserRound, type LucideIcon } from 'lucide-react-native';
import { useUniwind } from 'uniwind';

import { Icon } from '@/components/ui/icon';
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
        name="movies"
        options={{
          title: 'Movies',
          tabBarIcon: tabIcon(Clapperboard),
        }}
      />
      <Tabs.Screen
        name="tickets"
        options={{
          title: 'Tickets',
          tabBarIcon: tabIcon(Ticket),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: tabIcon(UserRound),
        }}
      />
    </Tabs>
  );
}
