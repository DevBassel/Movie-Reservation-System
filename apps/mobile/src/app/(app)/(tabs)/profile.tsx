import { Redirect, useRouter } from 'expo-router';
import { LogOut, UserRound } from 'lucide-react-native';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/hooks/use-auth';

export default function ProfileScreen() {
  const { user, logout, isAuthenticated } = useAuth();
  const router = useRouter();

  if (!isAuthenticated) {
    return <Redirect href="/" />;
  }

  const handleSignOut = async () => {
    await logout();
    router.replace('/');
  };

  return (
    <Screen>
      <View className="gap-1.5">
        <Text variant="h1" className="text-left">
          Profile
        </Text>
        <Text variant="muted" className="text-base">
          Manage your account and session.
        </Text>
      </View>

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
