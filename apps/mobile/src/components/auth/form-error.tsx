import { CircleAlert } from 'lucide-react-native';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

type FormErrorProps = {
  message: string | null;
};

export function FormError({ message }: FormErrorProps) {
  if (!message) return null;

  return (
    <View className="border-destructive/40 bg-destructive/10 flex-row items-start gap-2 rounded-md border p-3">
      <Icon as={CircleAlert} className="text-destructive mt-0.5 size-4" />
      <Text className="text-destructive flex-1 text-sm">{message}</Text>
    </View>
  );
}
