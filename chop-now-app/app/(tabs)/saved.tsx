import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { getApiErrorMessage } from '../../src/api/client';
import { listRestaurants } from '../../src/api/restaurants';
import { AppText } from '../../src/components/AppText';
import { RestaurantCard } from '../../src/components/cards';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/feedback';
import { AppHeader, openRestaurant } from '../../src/components/layout';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { colors, spacing } from '../../src/constants/theme';
import { useCustomer } from '../../src/state/CustomerProvider';
import type { Restaurant } from '../../src/types/api';

export default function SavedScreen() {
  const { savedRestaurantIds, toggleSavedRestaurant } = useCustomer();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRestaurants = async () => {
    setLoading(true);
    setError(null);
    try {
      setRestaurants(await listRestaurants({ page: 1, limit: 100 }));
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Saved restaurants could not be loaded.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRestaurants();
  }, []);

  const savedRestaurants = restaurants.filter((restaurant) => savedRestaurantIds.includes(restaurant.id));

  return (
    <ScreenContainer>
      <FlatList
        data={savedRestaurants}
        keyExtractor={(restaurant) => restaurant.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.heading}>
            <AppHeader locationLabel="YOUR COLLECTION" locationValue="Restaurants you love" />
            <AppText size="h1" weight="bold">Saved places</AppText>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <RestaurantCard
              restaurant={item}
              onPress={() => openRestaurant(item.id)}
              saved
              onToggleSaved={() => void toggleSavedRestaurant(item.id)}
            />
          </View>
        )}
        ListEmptyComponent={
          loading ? <LoadingState message="Loading saved places..." />
            : error ? <ErrorState message={error} onRetry={() => void loadRestaurants()} />
              : <EmptyState
                title="Save a place for later"
                description="Tap the heart on a restaurant to keep it close."
              />
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: spacing.xxxl },
  heading: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm },
  row: { marginHorizontal: spacing.lg, marginBottom: spacing.md },
});
