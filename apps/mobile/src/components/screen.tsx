import type { PropsWithChildren } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/utils';

type ScreenProps = PropsWithChildren<{
  scroll?: boolean;
  contentContainerClassName?: string;
}>;

export function Screen({ children, scroll = true, contentContainerClassName }: ScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="bg-background flex-1"
      style={{
        paddingTop: insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}>
      {scroll ? (
        <ScrollView
          className="flex-1"
          contentContainerClassName={cn(
            'w-full max-w-[720px] flex-grow gap-6 self-center px-4 pt-4 pb-12',
            contentContainerClassName,
          )}
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View
          className={cn(
            'w-full max-w-180 flex-1 gap-6 self-center px-4 pt-4 pb-12',
            contentContainerClassName,
          )}>
          {children}
        </View>
      )}
    </View>
  );
}
