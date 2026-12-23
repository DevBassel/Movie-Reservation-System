import { Pressable, View } from 'react-native';
import { Search, X } from 'lucide-react-native';

import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';

type MovieSearchBarProps = {
  value: string;
  onChangeText: (value: string) => void;
  onClear: () => void;
};

export function MovieSearchBar({ value, onChangeText, onClear }: MovieSearchBarProps) {
  return (
    <View className="justify-center">
      <View className="absolute left-3 z-10">
        <Icon as={Search} className="text-muted-foreground size-4" />
      </View>
      <Input
        value={value}
        onChangeText={onChangeText}
        placeholder="Search movies..."
        className="h-11 pr-10 pl-10"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel="Search movies"
      />
      {value ? (
        <Pressable
          onPress={onClear}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          className="absolute right-2 h-8 w-8 items-center justify-center rounded-full">
          <Icon as={X} className="text-muted-foreground size-4" />
        </Pressable>
      ) : null}
    </View>
  );
}
