import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type AuthFieldProps = Omit<React.ComponentProps<typeof Input>, 'secureTextEntry'> & {
  label: string;
  error?: string;
  secureTextEntry?: boolean;
};

export function AuthField({
  label,
  error,
  secureTextEntry = false,
  className,
  editable = true,
  ...props
}: AuthFieldProps) {
  const [isVisible, setIsVisible] = useState(false);
  const isPassword = secureTextEntry;

  return (
    <View className="gap-1.5">
      <Text variant="small" className="text-foreground">
        {label}
      </Text>
      <View>
        <Input
          className={cn('h-11', isPassword && 'pr-11', error && 'border-destructive', className)}
          editable={editable}
          secureTextEntry={isPassword && !isVisible}
          {...props}
        />
        {isPassword ? (
          <Pressable
            accessibilityLabel={isVisible ? 'Hide password' : 'Show password'}
            accessibilityRole="button"
            className="absolute top-0 right-0 h-11 w-11 items-center justify-center active:opacity-70"
            hitSlop={8}
            onPress={() => setIsVisible((visible) => !visible)}>
            <Icon as={isVisible ? EyeOff : Eye} className="text-muted-foreground size-5" />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text className="text-destructive text-xs">{error}</Text> : null}
    </View>
  );
}
