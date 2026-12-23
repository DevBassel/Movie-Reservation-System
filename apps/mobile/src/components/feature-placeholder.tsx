import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

type FeaturePlaceholderProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  emptyTitle: string;
  emptyDescription: string;
};

export function FeaturePlaceholder({
  title,
  description,
  icon,
  emptyTitle,
  emptyDescription,
}: FeaturePlaceholderProps) {
  return (
    <View className="gap-2">
      <Text variant="h1" className="text-left">
        {title}
      </Text>
      <Text variant="muted" className="text-base">
        {description}
      </Text>

      <Card className="mt-4 gap-4 py-6">
        <CardHeader className="gap-3">
          <View className="bg-secondary size-12 items-center justify-center rounded-full">
            <Icon as={icon} className="text-primary size-6" />
          </View>
          <CardTitle>{emptyTitle}</CardTitle>
          <CardDescription>{emptyDescription}</CardDescription>
        </CardHeader>
      </Card>
    </View>
  );
}
