import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { TicketPercent } from 'lucide-react-native';
import { getApiErrorMessage } from '../../src/api/client';
import { listOffers } from '../../src/api/offers';
import { AppText } from '../../src/components/AppText';
import { OfferCard } from '../../src/components/cards';
import { EmptyState, ErrorState, LoadingState } from '../../src/components/feedback';
import { AppHeader } from '../../src/components/layout';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { colors, spacing } from '../../src/constants/theme';
import type { Offer } from '../../src/types/api';

export default function OffersScreen() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOffers = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      setOffers(await listOffers());
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Offers could not be loaded.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadOffers();
  }, [loadOffers]);

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadOffers(true)}
            tintColor={colors.primary}
          />
        }
      >
        <AppHeader locationLabel="MADE FOR YOU" locationValue="Offers and updates" />
        <View style={styles.heading}>
          <AppText size="h1" weight="bold">Offers</AppText>
          <AppText color={colors.textSecondary}>Current deals from CHOP-Now and local restaurants.</AppText>
        </View>
        {loading ? (
          <LoadingState message="Finding your offers..." />
        ) : error && offers.length === 0 ? (
          <ErrorState message={error} onRetry={() => void loadOffers()} />
        ) : offers.length === 0 ? (
          <EmptyState
            title="No offers just yet"
            description="There aren’t any active promotions right now. Check back soon for something special."
            icon={TicketPercent}
            actionLabel="Explore the menu"
            onAction={() => router.replace('/(tabs)')}
          />
        ) : (
          <View style={styles.offerList}>
            {error ? <ErrorState message={error} onRetry={() => void loadOffers()} /> : null}
            {offers.map((offer) => (
              <OfferCard
                key={offer.id}
                offer={offer}
                onPress={() => Alert.alert('Offer code', `Apply ${offer.code} at checkout.`)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingBottom: spacing.xxxl },
  heading: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  offerList: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
});
