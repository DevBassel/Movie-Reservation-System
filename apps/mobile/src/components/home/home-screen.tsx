import { useRouter } from 'expo-router';
import { SlidersHorizontal } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

import { MovieCard } from './movie-card';
import { MovieCardSkeleton } from './movie-card-skeleton';
import { MovieFilterSheet } from './movie-filter-sheet';
import { MovieSearchBar } from './movie-search-bar';
import { useMovies, type MovieFilters } from './use-movies';

const SEARCH_DEBOUNCE_MS = 350;
const SKELETON_CARDS = [0, 1, 2];
const SEARCH_HEADER_HEIGHT = 60;
const SCROLL_DIRECTION_THRESHOLD = 6;

export function HomeScreen() {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<MovieFilters>({ category: null, showtime: 'all' });
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [headerTranslateY] = useState(() => new Animated.Value(0));
  const lastScrollY = useRef(0);
  const isHeaderHidden = useRef(false);

  const showSearchHeader = useCallback(() => {
    if (!isHeaderHidden.current) return;
    isHeaderHidden.current = false;
    Animated.timing(headerTranslateY, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [headerTranslateY]);

  const hideSearchHeader = useCallback(() => {
    if (isHeaderHidden.current) return;
    isHeaderHidden.current = true;
    Animated.timing(headerTranslateY, {
      toValue: -SEARCH_HEADER_HEIGHT,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [headerTranslateY]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetY = event.nativeEvent.contentOffset.y;
      const delta = offsetY - lastScrollY.current;
      lastScrollY.current = offsetY;

      if (offsetY <= SCROLL_DIRECTION_THRESHOLD) {
        showSearchHeader();
        return;
      }

      if (delta > SCROLL_DIRECTION_THRESHOLD) {
        hideSearchHeader();
      } else if (delta < -SCROLL_DIRECTION_THRESHOLD) {
        showSearchHeader();
      }
    },
    [hideSearchHeader, showSearchHeader],
  );

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const {
    movies,
    categories,
    total,
    isLoading,
    isLoadingMore,
    isRefreshing,
    error,
    retry,
    refresh,
    loadMore,
  } = useMovies(search, filters);

  const activeFilterCount = (filters.category ? 1 : 0) + (filters.showtime !== 'all' ? 1 : 0);
  const canLoadMore = !isLoading && movies.length < total;

  return (
    <View className="flex-1">
      <Screen
        contentContainerClassName="gap-4 pt-[76px] pb-28"
        refreshing={isRefreshing}
        onRefresh={() => void refresh()}
        headerHeight={SEARCH_HEADER_HEIGHT}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        header={
          <Animated.View
            className="bg-background border-border h-[60px] border-b"
            style={{ transform: [{ translateY: headerTranslateY }] }}>
            <View className="w-full max-w-[720px] flex-1 justify-center self-center px-4">
              <MovieSearchBar
                value={searchInput}
                onChangeText={setSearchInput}
                onClear={() => {
                  setSearchInput('');
                  setSearch('');
                }}
              />
            </View>
          </Animated.View>
        }>
        <View className="gap-1.5">
          <Text variant="small" className="text-primary tracking-widest uppercase">
            Coming movies
          </Text>
        </View>

        {!isLoading && !error ? (
          <View className="flex-row items-center justify-between gap-3">
            <Text variant="muted">
              {total} {total === 1 ? 'movie' : 'movies'}
            </Text>
            {activeFilterCount > 0 ? (
              <Text variant="small" className="text-primary">
                {activeFilterCount} {activeFilterCount === 1 ? 'filter' : 'filters'} active
              </Text>
            ) : null}
          </View>
        ) : null}

        {isLoading ? (
          <View className="gap-4" accessible accessibilityLabel="Loading movies">
            {SKELETON_CARDS.map((item) => (
              <MovieCardSkeleton key={item} />
            ))}
          </View>
        ) : error && movies.length === 0 ? (
          <Card className="gap-4 py-6">
            <CardHeader className="gap-2">
              <CardTitle>Could not load movies</CardTitle>
              <CardDescription>{error}</CardDescription>
            </CardHeader>
            <View className="px-6">
              <Button onPress={retry}>
                <Text>Try again</Text>
              </Button>
            </View>
          </Card>
        ) : movies.length === 0 ? (
          <Card className="gap-4 py-6">
            <CardHeader className="gap-2">
              <CardTitle>No movies found</CardTitle>
              <CardDescription>Try a different search or adjust the filters.</CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <View className="gap-4">
            {movies.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                onPress={() =>
                  router.push({ pathname: '/movie/[id]', params: { id: String(movie.id) } })
                }
              />
            ))}

            {error ? (
              <View className="items-center gap-2">
                <Text variant="muted" className="text-center">
                  {error}
                </Text>
                <Button variant="outline" size="sm" onPress={retry}>
                  <Text>Retry</Text>
                </Button>
              </View>
            ) : null}

            {isLoadingMore ? (
              <MovieCardSkeleton />
            ) : canLoadMore ? (
              <Button variant="outline" onPress={() => void loadMore()}>
                <Text>Load more</Text>
              </Button>
            ) : null}

            {!canLoadMore && movies.length > 0 && !error ? (
              <Text variant="muted" className="text-center">
                {"You've reached the end of the list."}
              </Text>
            ) : null}
          </View>
        )}
      </Screen>

      <Button
        size="icon"
        onPress={() => setIsFilterOpen(true)}
        accessibilityLabel="Open filters"
        className="bg-primary absolute right-5 bottom-6 h-14 w-14 rounded-full shadow-lg">
        <Icon as={SlidersHorizontal} className="text-primary-foreground size-6" />
      </Button>

      {activeFilterCount > 0 ? (
        <View
          pointerEvents="none"
          className="bg-destructive absolute right-3 bottom-16 h-6 w-6 items-center justify-center rounded-full">
          <Text className="text-xs font-bold text-white">{activeFilterCount}</Text>
        </View>
      ) : null}

      <MovieFilterSheet
        visible={isFilterOpen}
        categories={categories}
        filters={filters}
        onClose={() => setIsFilterOpen(false)}
        onApply={setFilters}
      />
    </View>
  );
}
