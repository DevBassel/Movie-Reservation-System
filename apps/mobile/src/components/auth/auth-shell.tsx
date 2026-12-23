import { ArrowLeft, Clapperboard } from 'lucide-react-native';
import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

type AuthShellProps = PropsWithChildren<{
  title: string;
  subtitle: string;
  onBack?: () => void;
}>;

export function AuthShell({ title, subtitle, onBack, children }: AuthShellProps) {
  return (
    <Screen contentContainerClassName="gap-0 pt-2">
      <View className="w-full max-w-[440px] gap-6 self-center">
        {onBack ? (
          <Button variant="ghost" size="sm" className="self-start px-0" onPress={onBack}>
            <Icon as={ArrowLeft} className="size-4" />
            <Text>Back</Text>
          </Button>
        ) : null}

        <View className="gap-3">
          <View className="bg-primary size-12 items-center justify-center rounded-full">
            <Icon as={Clapperboard} className="text-primary-foreground size-6" />
          </View>
          <Text variant="h1" className="text-left">
            {title}
          </Text>
          <Text variant="muted" className="text-base">
            {subtitle}
          </Text>
        </View>

        <Card className="gap-0 py-6">
          <CardContent className="gap-5">{children}</CardContent>
        </Card>
      </View>
    </Screen>
  );
}
