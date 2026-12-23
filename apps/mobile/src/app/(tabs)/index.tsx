import { useRouter } from 'expo-router';
import { ArrowRight, Cloud, Compass, Film, Palette } from 'lucide-react-native';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { env, isApiUrlConfigured } from '@/config/env';

const foundationItems = [
  { icon: Compass, label: 'Expo Router with typed routes' },
  { icon: Palette, label: 'Light and dark theme tokens' },
  { icon: Cloud, label: 'Typed API client with auth support' },
] as const;

export default function HomeScreen() {
  const router = useRouter();

  return (
    <Screen>
      <View className="gap-1.5">
        <Text variant="small" className="text-primary tracking-widest uppercase">
          Movie Reservation
        </Text>
        <Text variant="h1" className="text-left">
          Your seat is waiting.
        </Text>
        <Text variant="muted" className="text-base">
          Browse movies, pick your seats, and keep every ticket in one place.
        </Text>
      </View>

      <Card className="gap-4 py-6">
        <CardHeader className="gap-3">
          <View className="bg-primary size-12 items-center justify-center rounded-full">
            <Icon as={Film} className="text-primary-foreground size-6" />
          </View>
          <CardTitle className="text-xl">Plan your next cinema night</CardTitle>
          <CardDescription>
            The movie catalog and seat picker will plug into this foundation next.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onPress={() => router.push('/movies')}>
            <Text>Browse movies</Text>
            <Icon as={ArrowRight} />
          </Button>
        </CardContent>
      </Card>

      <View className="gap-3">
        <Text variant="h3">Foundation</Text>
        <Card className="gap-0 py-2">
          <CardContent className="gap-1 py-2">
            {foundationItems.map((item) => (
              <View key={item.label} className="flex-row items-center gap-3 py-2">
                <View className="bg-secondary size-8 items-center justify-center rounded-full">
                  <Icon as={item.icon} className="text-primary size-4" />
                </View>
                <Text className="flex-1">{item.label}</Text>
              </View>
            ))}
          </CardContent>
        </Card>
      </View>

      <View className="gap-3">
        <Text variant="h3">API connection</Text>
        <Card className="gap-0 py-4">
          <CardContent className="gap-3">
            <View className="flex-row items-center justify-between gap-3">
              <Text variant="large">API endpoint</Text>
              <Badge variant={isApiUrlConfigured ? 'secondary' : 'outline'}>
                <Text>{isApiUrlConfigured ? 'Configured' : 'Fallback'}</Text>
              </Badge>
            </View>
            <Text variant="code" selectable className="self-start">
              {env.apiUrl}
            </Text>
            {!isApiUrlConfigured ? (
              <Text variant="muted">
                Copy .env.example to .env to point at a device-reachable API host.
              </Text>
            ) : null}
          </CardContent>
        </Card>
      </View>
    </Screen>
  );
}
