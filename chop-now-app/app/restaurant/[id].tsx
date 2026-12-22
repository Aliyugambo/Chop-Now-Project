import React, { useCallback, useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Clock3, Heart, Star } from 'lucide-react-native';
import { getApiErrorMessage } from '../../src/api/client';
import { getRestaurant, getRestaurantMenus } from '../../src/api/restaurants';
import { AppText } from '../../src/components/AppText';
import { IconButton, PrimaryButton, SecondaryButton } from '../../src/components/controls';
import { MealCard, PriceText } from '../../src/components/cards';
import { EmptyState, ErrorState, ImagePlaceholder, LoadingState, StatusBadge } from '../../src/components/feedback';
import { SectionHeading } from '../../src/components/layout';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { colors, iconSizes, spacing } from '../../src/constants/theme';
import type { MenuItem, Restaurant } from '../../src/types/api';
import { useCustomer } from '../../src/state/CustomerProvider';

export default function RestaurantDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [restaurantError, setRestaurantError] = useState<string | null>(null);
  const [loadingRestaurant, setLoadingRestaurant] = useState(true);
  const [addingItemId, setAddingItemId] = useState<string | null>(null);
  const [pendingItem, setPendingItem] = useState<MenuItem | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [addFeedback, setAddFeedback] = useState<string | null>(null);
  const { cart, addToCart, savedRestaurantIds, toggleSavedRestaurant, clearCart } = useCustomer();

  const loadRestaurant = useCallback(async () => {
    setLoadingRestaurant(true);
    setRestaurantError(null);
    try {
      const [response, menuItems] = await Promise.all([
        getRestaurant(id),
        getRestaurantMenus(id),
      ]);
      setRestaurant(response);
      setMenus(menuItems);
    } catch (loadError) {
      setRestaurantError(getApiErrorMessage(loadError, 'Restaurant details could not be loaded.'));
    } finally {
      setLoadingRestaurant(false);
    }
  }, [id]);

  useEffect(() => {
    setRestaurant(null);
    setMenus([]);
    void loadRestaurant();
  }, [loadRestaurant]);

  const handleAddToCart = async (item: MenuItem) => {
    if (!restaurant) return;
    setAddingItemId(item.id);
    setAddError(null);
    setAddFeedback(null);
    try {
      await addToCart(item, restaurant.id);
      setAddFeedback(`${item.name} added to your cart.`);
    } catch (error) {
      if (error instanceof Error && error.message.includes('one restaurant')) {
        setPendingItem(item);
      } else {
        setAddError(getApiErrorMessage(error, 'Could not add this item. Please try again.'));
      }
    } finally {
      setAddingItemId(null);
    }
  };

  const replaceCartAndAddItem = async () => {
    if (!pendingItem || !restaurant) return;

    const item = pendingItem;
    setAddingItemId(item.id);
    setAddError(null);
    try {
      await clearCart();
      await addToCart(item, restaurant.id);
      setPendingItem(null);
      setAddFeedback(`${item.name} added to your cart.`);
    } catch (error) {
      setAddError(getApiErrorMessage(error, 'Could not replace the cart. Please try again.'));
    } finally {
      setAddingItemId(null);
    }
  };

  if (loadingRestaurant && !restaurant) {
    return (
      <ScreenContainer>
        <LoadingState message="Loading restaurant..." />
      </ScreenContainer>
    );
  }

  if (!restaurant) {
    return (
      <ScreenContainer>
        <View style={styles.errorScreen}>
          <IconButton icon={ArrowLeft} label="Go back" onPress={() => router.back()} />
          <ErrorState message={restaurantError ?? 'Restaurant details are unavailable.'} onRetry={() => void loadRestaurant()} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.cover}>
          <ImagePlaceholder
            accessibilityLabel={`${restaurant.name} cover`}
            style={styles.coverImage}
            uri={restaurant.coverImage || restaurant.logo}
          />
          <View style={styles.backButton}>
            <IconButton icon={ArrowLeft} label="Go back" onPress={() => router.back()} />
          </View>
          <View style={styles.saveButton}>
            <IconButton
              active={savedRestaurantIds.includes(restaurant.id)}
              icon={Heart}
              label={savedRestaurantIds.includes(restaurant.id) ? 'Remove from saved restaurants' : 'Save restaurant'}
              onPress={() => void toggleSavedRestaurant(restaurant.id)}
            />
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.restaurantIntro}>
            <AppText size="h1" weight="bold">{restaurant.name}</AppText>
            {restaurant.description ? (
              <AppText color={colors.textSecondary} style={styles.description}>
                {restaurant.description}
              </AppText>
            ) : null}
            <View style={styles.quickFacts}>
              <View style={styles.quickFact}>
                <Star color={colors.warning} fill={colors.warning} size={iconSizes.sm} strokeWidth={1.8} />
                <AppText size="small" weight="semibold">{restaurant.rating.toFixed(1)}</AppText>
              </View>
              <View style={styles.quickFact}>
                <Clock3 color={colors.textSecondary} size={iconSizes.sm} strokeWidth={1.8} />
                <AppText color={colors.textSecondary} size="small">
                  {restaurant.preparationTime ?? '—'} min
                </AppText>
              </View>
              <StatusBadge
                label={restaurant.isOpen ? 'Open now' : 'Closed'}
                tone={restaurant.isOpen ? 'success' : 'neutral'}
              />
            </View>
          </View>

          <View style={styles.deliveryPanel}>
            <View style={styles.deliveryRow}>
              <AppText color={colors.textSecondary} size="small">Delivery fee</AppText>
              {restaurant.isDeliveryAvailable ? (
                <PriceText amount={restaurant.deliveryFee} />
              ) : (
                <StatusBadge label="Unavailable" tone="warning" />
              )}
            </View>
            <View style={styles.deliveryRow}>
              <AppText color={colors.textSecondary} size="small">Minimum order</AppText>
              <PriceText amount={restaurant.minimumOrder ?? 0} />
            </View>
            <View style={styles.deliveryOptions}>
              {restaurant.isDeliveryAvailable ? <StatusBadge label="Delivery" tone="information" /> : null}
              {restaurant.isPickupAvailable ? <StatusBadge label="Pickup" tone="information" /> : null}
            </View>
          </View>

          <SectionHeading title="Menu" subtitle="Freshly prepared by the kitchen" />
          {addError ? (
            <AppText accessibilityRole="alert" color={colors.error} size="small">{addError}</AppText>
          ) : addFeedback ? (
            <AppText accessibilityLiveRegion="polite" color={colors.primary} size="small" weight="semibold">
              {addFeedback}
            </AppText>
          ) : null}
          {menus.length ? (
            <View style={styles.menuList}>
              {menus.map((meal) => (
                <MealCard
                  key={meal.id}
                  meal={meal}
                  quantity={cart.find((line) => line.item.id === meal.id)?.quantity ?? 0}
                  isAdding={addingItemId === meal.id}
                  onAdd={() => {
                    if (addingItemId !== meal.id) void handleAddToCart(meal);
                  }}
                />
              ))}
            </View>
          ) : (
            <EmptyState
              title="Menu coming soon"
              description="This restaurant has not added any menu items yet."
            />
          )}
        </View>
      </ScrollView>
      <Modal
        animationType="fade"
        onRequestClose={() => {
          if (!addingItemId) setPendingItem(null);
        }}
        transparent
        visible={pendingItem !== null}
      >
        <View style={styles.modalBackdrop}>
          <View accessibilityViewIsModal style={styles.modalContent}>
            <AppText size="h3" weight="bold">Start a new cart?</AppText>
            <AppText color={colors.textSecondary}>
              Your cart has items from another restaurant. Clear it and add {pendingItem?.name ?? 'this item'} instead?
            </AppText>
            {addError ? (
              <AppText accessibilityRole="alert" color={colors.error} size="small">{addError}</AppText>
            ) : null}
            <PrimaryButton disabled={addingItemId !== null} onPress={() => void replaceCartAndAddItem()}>
              {addingItemId === pendingItem?.id ? 'Adding item...' : 'Clear cart and add'}
            </PrimaryButton>
            <SecondaryButton
              disabled={addingItemId !== null}
              onPress={() => {
                setPendingItem(null);
                setAddError(null);
              }}
            >
              Keep current cart
            </SecondaryButton>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: spacing.xl },
  cover: { width: '100%', aspectRatio: 1.55 },
  coverImage: { width: '100%', height: '100%' },
  backButton: { position: 'absolute', top: spacing.md, left: spacing.md },
  saveButton: { position: 'absolute', top: spacing.md, right: spacing.md },
  body: { padding: spacing.lg, gap: spacing.lg },
  restaurantIntro: { gap: spacing.sm },
  description: { lineHeight: 21 },
  quickFacts: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.md },
  quickFact: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  deliveryPanel: {
    padding: spacing.md,
    gap: spacing.md,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  deliveryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  deliveryOptions: { flexDirection: 'row', gap: spacing.sm },
  menuList: { gap: spacing.md },
  errorScreen: { flex: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.lg },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  modalContent: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
});
