import type { PropsWithChildren, ReactNode } from 'react';
import { RefreshControl, ScrollView, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUniwind } from 'uniwind';

import { THEME } from '@/lib/theme';
import { cn } from '@/lib/utils';

type ScreenProps = PropsWithChildren<{
  scroll?: boolean;
  contentContainerClassName?: string;
  refreshing?: boolean;
  onRefresh?: () => void;
  background?: ReactNode;
  header?: ReactNode;
  headerHeight?: number;
  onScroll?: ScrollViewProps['onScroll'];
  scrollEventThrottle?: number;
}>;

export function Screen({
  children,
  scroll = true,
  contentContainerClassName,
  refreshing = false,
  onRefresh,
  background,
  header,
  headerHeight = 0,
  onScroll,
  scrollEventThrottle,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const { theme } = useUniwind();
  const colors = THEME[theme === 'dark' ? 'dark' : 'light'];

  return (
    <View
      className="bg-background flex-1"
      style={{
        paddingTop: insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}>
      {background ? (
        <View pointerEvents="none" className="absolute inset-0 overflow-hidden">
          {background}
        </View>
      ) : null}
      {scroll ? (
        <View className="flex-1">
          {header ? (
            <View
              pointerEvents="box-none"
              className="absolute top-0 right-0 left-0 z-20 overflow-hidden"
              style={{ height: headerHeight, elevation: 4 }}>
              {header}
            </View>
          ) : null}
          <ScrollView
            className="flex-1"
            contentContainerClassName={cn(
              'w-full max-w-[720px] flex-grow gap-6 self-center px-4 pt-4 pb-12',
              contentContainerClassName,
            )}
            automaticallyAdjustKeyboardInsets
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            alwaysBounceVertical={Boolean(onRefresh)}
            onScroll={onScroll}
            scrollEventThrottle={scrollEventThrottle}
            refreshControl={
              onRefresh ? (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor={colors.primary}
                  colors={[colors.primary]}
                  progressBackgroundColor={colors.card}
                  progressViewOffset={header ? headerHeight : 0}
                />
              ) : undefined
            }>
            {children}
          </ScrollView>
        </View>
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
