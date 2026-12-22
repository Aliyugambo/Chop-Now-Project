import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { Compass } from 'lucide-react-native';
import { getApiErrorMessage } from '../../src/api/client';
import { listRestaurants } from '../../src/api/restaurants';
import { AppText } from '../../src/components/AppText';
import { RestaurantCard } from '../../src/components/cards';
import { CategoryChip, SearchInput } from '../../src/components/controls';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/feedback';
import { AppHeader, openRestaurant, SectionHeading } from '../../src/components/layout';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { spacing } from '../../src/constants/theme';
import type { Restaurant } from '../../src/types/api';

export default function SearchScreen() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRestaurants = async () => {
    try {
      setError(null);
      setLoading(true);
      const response = await listRestaurants({ page: 1, limit: 100 });
      setRestaurants(response);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Search could not be loaded.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRestaurants();
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(restaurants.flatMap((restaurant) =>
      (restaurant.categories ?? []).map((category) =>
        typeof category === 'string' ? category : category.name,
      ),
    ))),
    [restaurants],
  );
  const results = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return restaurants.filter((restaurant) => {
      const categories = (restaurant.categories ?? []).map((category) =>
        typeof category === 'string' ? category : category.name,
      );
      const matchesCategory = selectedCategory === 'All' || categories.includes(selectedCategory);
      const searchableText = [
        restaurant.name,
        restaurant.description,
        restaurant.city,
        restaurant.state,
        ...categories,
      ].filter(Boolean).join(' ').toLocaleLowerCase();
      return matchesCategory && (!normalizedQuery || searchableText.includes(normalizedQuery));
    });
  }, [query, restaurants, selectedCategory]);

  return (
    <ScreenContainer>
      <FlatList
        data={results}
        keyExtractor={(restaurant) => restaurant.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <AppHeader
              locationIcon={Compass}
              locationLabel="DISCOVER"
              locationValue="Restaurants and dishes"
            />
            <View style={styles.searchContent}>
              <AppText size="h1" weight="bold">Find your next meal.</AppText>
              <SearchInput
                autoFocus
                onChangeText={setQuery}
                placeholder="Search restaurants or categories"
                value={query}
              />
              {categories.length > 0 ? (
                <View style={styles.categorySection}>
                  <AppText size="h3" weight="semibold">Browse by category</AppText>
                  <ScrollView
                    contentContainerStyle={styles.categoryList}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                  >
                    <CategoryChip
                      iconName="all"
                      label="All"
                      selected={selectedCategory === 'All'}
                      onPress={() => setSelectedCategory('All')}
                    />
                    {categories.map((category) => (
                      <CategoryChip
                        key={category}
                        iconName={category}
                        label={category}
                        selected={selectedCategory === category}
                        onPress={() => setSelectedCategory(category)}
                      />
                    ))}
                  </ScrollView>
                </View>
              ) : null}
              <SectionHeading
                title={query.trim() ? 'Search results' : 'All restaurants'}
                subtitle={loading ? 'Loading...' : `${results.length} found`}
              />
              {error && restaurants.length > 0 ? (
                <ErrorState message={error} onRetry={() => void loadRestaurants()} />
              ) : null}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.restaurantItem}>
            <RestaurantCard restaurant={item} onPress={() => openRestaurant(item.id)} />
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <LoadingState message="Loading restaurants..." />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadRestaurants()} />
          ) : (
            <EmptyState
              title={query.trim() ? 'No matches found' : 'No restaurants to show'}
              description={query.trim() ? 'Try a different search or category.' : 'Check back soon for more places to eat.'}
            />
          )
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listContent: { paddingBottom: spacing.xxxl },
  searchContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  categorySection: { gap: spacing.sm },
  categoryList: { gap: spacing.sm, paddingVertical: spacing.xs },
  restaurantItem: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
});
