import { X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

import { DEFAULT_MOVIE_FILTERS, type MovieFilters, type ShowtimeFilter } from './use-movies';

const SHOWTIME_OPTIONS: { label: string; value: ShowtimeFilter }[] = [
  { label: 'Any time', value: 'all' },
  { label: 'Today', value: 'today' },
  { label: 'Tomorrow', value: 'tomorrow' },
  { label: 'Next 7 days', value: 'week' },
];

type MovieFilterSheetProps = {
  visible: boolean;
  categories: string[];
  filters: MovieFilters;
  onClose: () => void;
  onApply: (filters: MovieFilters) => void;
};

type FilterChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

function FilterChip({ label, selected, onPress }: FilterChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={cn(
        'rounded-full border px-3 py-1.5',
        selected ? 'border-primary bg-primary' : 'border-border bg-background',
      )}>
      <Text
        className={cn(
          'text-sm font-medium',
          selected ? 'text-primary-foreground' : 'text-foreground',
        )}>
        {label}
      </Text>
    </Pressable>
  );
}

type MovieFilterSheetContentProps = Omit<MovieFilterSheetProps, 'visible'>;

function MovieFilterSheetContent({
  categories,
  filters,
  onClose,
  onApply,
}: MovieFilterSheetContentProps) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<MovieFilters>(filters);

  return (
    <View className="flex-1 justify-end bg-black/50">
      <Pressable
        className="absolute inset-0"
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close filters"
      />

      <View
        className="bg-card border-border rounded-t-3xl border px-5 pt-5"
        style={{ paddingBottom: insets.bottom + 20 }}>
        <View className="mb-5 flex-row items-center justify-between">
          <Text variant="h3">Filters</Text>
          <Button variant="ghost" size="icon" onPress={onClose} accessibilityLabel="Close">
            <Icon as={X} />
          </Button>
        </View>

        <View className="gap-3">
          <Text variant="large">Category</Text>
          <View className="flex-row flex-wrap gap-2">
            <FilterChip
              label="All"
              selected={draft.category === null}
              onPress={() => setDraft((current) => ({ ...current, category: null }))}
            />
            {categories.map((name) => (
              <FilterChip
                key={name}
                label={name}
                selected={draft.category === name}
                onPress={() => setDraft((current) => ({ ...current, category: name }))}
              />
            ))}
          </View>
        </View>

        <View className="mt-5 gap-3">
          <Text variant="large">Showtime</Text>
          <View className="flex-row flex-wrap gap-2">
            {SHOWTIME_OPTIONS.map((option) => (
              <FilterChip
                key={option.value}
                label={option.label}
                selected={draft.showtime === option.value}
                onPress={() => setDraft((current) => ({ ...current, showtime: option.value }))}
              />
            ))}
          </View>
        </View>

        <View className="mt-6 flex-row gap-3">
          <Button
            variant="outline"
            className="flex-1"
            onPress={() => setDraft(DEFAULT_MOVIE_FILTERS)}>
            <Text>Reset</Text>
          </Button>
          <Button
            className="flex-1"
            onPress={() => {
              onApply(draft);
              onClose();
            }}>
            <Text>Apply filters</Text>
          </Button>
        </View>
      </View>
    </View>
  );
}

export function MovieFilterSheet({
  visible,
  categories,
  filters,
  onClose,
  onApply,
}: MovieFilterSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {visible ? (
        <MovieFilterSheetContent
          categories={categories}
          filters={filters}
          onClose={onClose}
          onApply={onApply}
        />
      ) : null}
    </Modal>
  );
}
