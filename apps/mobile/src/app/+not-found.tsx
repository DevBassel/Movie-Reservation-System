import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

export default function NotFoundScreen() {
  const router = useRouter();

  return (
    <Screen scroll={false} contentContainerClassName="items-center justify-center">
      <View className="items-center gap-3">
        <Text variant="h3">This screen doesn&apos;t exist.</Text>
        <Text variant="muted" className="text-center text-base">
          The link may be outdated, or the route has moved.
        </Text>
        <Button className="mt-3" onPress={() => router.replace('/')}>
          <Text>Go to home</Text>
        </Button>
      </View>
    </Screen>
  );
}
