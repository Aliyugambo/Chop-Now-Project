import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowUpRight, Clock3, Heart, MapPin, Plus, Star, UtensilsCrossed } from 'lucide-react-native';
import { Restaurant, MenuItem, Offer } from '../types/api';
import { formatNGN } from '../utils/currency';
import { AppText } from './AppText';
import { ImagePlaceholder, StatusBadge } from './feedback';
import { colors, elevation, iconSizes, radii, spacing } from '../constants/theme';

export function PriceText({ amount, prominent = false }: { amount: number; prominent?: boolean }) {
  return (
    <AppText color={colors.primary} size={prominent ? 'h3' : 'body'} weight="bold">
      {formatNGN(amount)}
    </AppText>
  );
}

export function RestaurantCard({
  restaurant,
  onPress,
  saved = false,
  onToggleSaved,
}: {
  restaurant: Restaurant;
  onPress: () => void;
  saved?: boolean;
  onToggleSaved?: () => void;
}) {
  const availability = restaurant.isOpen
    ? { label: 'Open now', tone: 'success' as const }
    : { label: 'Closed', tone: 'neutral' as const };
  const categories = (restaurant.categories ?? []).map((category) =>
    typeof category === 'string' ? category : category.name,
  );
  const deliverySummary = restaurant.isDeliveryAvailable !== false
    ? `Delivery ${formatNGN(restaurant.deliveryFee)}`
    : restaurant.isPickupAvailable
      ? 'Pickup available'
      : 'Unavailable';

  return (
    <Pressable
      accessibilityLabel={`View ${restaurant.name}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.restaurantCard, pressed && styles.pressedCard]}
    >
      <View style={styles.restaurantImageWrap}>
        <ImagePlaceholder
          accessibilityLabel={`${restaurant.name} restaurant`}
          style={styles.restaurantImage}
          uri={restaurant.coverImage || restaurant.logo}
        />
        <View style={styles.imageBadge}>
          <StatusBadge label={availability.label} tone={availability.tone} />
        </View>
        <View style={styles.imageArrow}>
          <ArrowUpRight color={colors.textPrimary} size={iconSizes.sm} strokeWidth={2} />
        </View>
        {onToggleSaved ? (
          <Pressable
            accessibilityLabel={saved ? 'Remove from saved restaurants' : 'Save restaurant'}
            accessibilityRole="button"
            onPress={(event) => {
              event.stopPropagation();
              onToggleSaved();
            }}
            style={styles.saveButton}
          >
            <Heart
              color={saved ? colors.primary : colors.textPrimary}
              fill={saved ? colors.primary : 'transparent'}
              size={iconSizes.sm}
              strokeWidth={2}
            />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.restaurantContent}>
        <View style={styles.restaurantTitleRow}>
          <AppText numberOfLines={1} size="h3" weight="semibold" style={styles.restaurantName}>
            {restaurant.name}
          </AppText>
          <View style={styles.rating}>
            <Star color={colors.warning} fill={colors.warning} size={14} strokeWidth={1.8} />
            <AppText size="small" weight="semibold">{restaurant.rating.toFixed(1)}</AppText>
          </View>
        </View>
        {categories.length ? (
          <AppText color={colors.textSecondary} numberOfLines={1} size="small">
            {categories.join(' · ')}
          </AppText>
        ) : null}
        <View style={styles.restaurantMeta}>
          <View style={styles.metaItem}>
            <Clock3 color={colors.textSecondary} size={iconSizes.xs} strokeWidth={1.8} />
            <AppText color={colors.textSecondary} size="small">
              {restaurant.preparationTime ?? 0} min
            </AppText>
          </View>
          <View style={styles.metaItem}>
            <MapPin color={colors.textSecondary} size={iconSizes.xs} strokeWidth={1.8} />
            <AppText color={colors.textSecondary} numberOfLines={1} size="small">
              {restaurant.city || restaurant.state || restaurant.addressLine || 'Delivery available'}
            </AppText>
          </View>
          <AppText color={colors.textSecondary} size="small">{deliverySummary}</AppText>
        </View>
      </View>
    </Pressable>
  );
}

export function MealCard({
  meal,
  quantity = 0,
  isAdding = false,
  onAdd,
}: {
  meal: MenuItem;
  quantity?: number;
  isAdding?: boolean;
  onAdd?: () => void;
}) {
  return (
    <View style={styles.mealCard}>
      <ImagePlaceholder
        accessibilityLabel={`${meal.name} dish`}
        style={styles.mealImage}
        uri={meal.imageUrl}
      />
      <View style={styles.mealContent}>
        <AppText numberOfLines={1} size="h3" weight="semibold">{meal.name}</AppText>
        {meal.description ? (
          <AppText color={colors.textSecondary} numberOfLines={2} size="small" style={styles.mealDescription}>
            {meal.description}
          </AppText>
        ) : null}
        <PriceText amount={meal.price} />
        {quantity > 0 ? (
          <AppText color={colors.primary} size="caption" weight="semibold">
            {quantity} in cart
          </AppText>
        ) : null}
      </View>
      {onAdd ? (
        <Pressable
          accessibilityLabel={`Add ${meal.name} to cart${quantity > 0 ? `, ${quantity} currently in cart` : ''}`}
          accessibilityRole="button"
          accessibilityState={{ disabled: isAdding }}
          disabled={isAdding}
          onPress={onAdd}
          style={({ pressed }) => [styles.addMealButton, pressed && styles.pressedCard]}
        >
          {isAdding
            ? <ActivityIndicator color={colors.surface} size="small" />
            : <Plus color={colors.surface} size={iconSizes.sm} strokeWidth={2.5} />}
        </Pressable>
      ) : null}
    </View>
  );
}

export function FoodGridCard({
  item,
  restaurantName,
  preparationTime,
  quantity = 0,
  isAdding = false,
  onAdd,
}: {
  item: MenuItem;
  restaurantName: string;
  preparationTime?: number;
  quantity?: number;
  isAdding?: boolean;
  onAdd: () => void;
}) {
  return (
    <View style={styles.foodCard}>
      <View style={styles.foodCopy}>
        <AppText numberOfLines={2} size="h3" weight="semibold" style={styles.foodName}>
          {item.name}
        </AppText>
        <PriceText amount={item.price} />
      </View>
      <ImagePlaceholder
        accessibilityLabel={`${item.name} dish`}
        icon={UtensilsCrossed}
        style={styles.foodImage}
        uri={item.imageUrl}
      />
      <View style={styles.foodFooter}>
        <View style={styles.foodMeta}>
          <AppText color={colors.textSecondary} numberOfLines={1} size="caption" weight="medium">
            {restaurantName}
          </AppText>
          {preparationTime ? (
            <View style={styles.foodPrepTime}>
              <Clock3 color={colors.textSecondary} size={iconSizes.xs} strokeWidth={1.8} />
              <AppText color={colors.textSecondary} size="caption">{preparationTime} min</AppText>
            </View>
          ) : null}
          {quantity > 0 ? (
            <AppText color={colors.primary} size="caption" weight="semibold">
              {quantity} in cart
            </AppText>
          ) : null}
        </View>
        <Pressable
          accessibilityLabel={`Add ${item.name} from ${restaurantName} to cart`}
          accessibilityRole="button"
          accessibilityState={{ disabled: isAdding }}
          disabled={isAdding}
          onPress={onAdd}
          style={({ pressed }) => [styles.foodAddButton, pressed && styles.pressedCard]}
        >
          {isAdding
            ? <ActivityIndicator color={colors.surface} size="small" />
            : <Plus color={colors.surface} size={iconSizes.md} strokeWidth={2.5} />}
        </Pressable>
      </View>
    </View>
  );
}

export function OfferCard({ offer, onPress }: { offer: Offer; onPress: () => void }) {
  const discount = offer.type === 'PERCENTAGE'
    ? `${offer.value}% OFF`
    : `${formatNGN(offer.value)} OFF`;

  return (
    <Pressable
      accessibilityLabel={`${offer.code}: ${discount}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.offerCard, pressed && styles.pressedCard]}
    >
      <LinearGradient
        colors={['#21251A', '#343321', '#50321D']}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={styles.offerGradient}
      >
        <View style={styles.offerCopy}>
          <AppText color="#E6E7D6" size="caption" weight="semibold">
            {offer.description || 'A little something for your next order'}
          </AppText>
          <AppText color={colors.surface} size="h1" weight="extrabold">{discount}</AppText>
          <View style={styles.offerCode}>
            <AppText color={colors.surface} size="caption" weight="bold">{offer.code}</AppText>
          </View>
          <AppText color="#D9E7C3" size="caption">
            {offer.minimumOrder > 0 ? `Min. order ${formatNGN(offer.minimumOrder)}` : 'Tap to view offer'}
          </AppText>
        </View>
        <AppText style={styles.offerFoodArt}>🍕</AppText>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  restaurantCard: {
    overflow: 'hidden',
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...elevation.card,
  },
  pressedCard: { opacity: 0.9, transform: [{ scale: 0.99 }] },
  restaurantImageWrap: { width: '100%', aspectRatio: 1.9, overflow: 'hidden' },
  restaurantImage: { width: '100%', height: '100%' },
  imageBadge: { position: 'absolute', top: spacing.md, left: spacing.md },
  imageArrow: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
  },
  saveButton: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
  },
  restaurantContent: { padding: spacing.md, gap: spacing.sm },
  restaurantTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  restaurantName: { flex: 1 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  restaurantMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  mealCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    gap: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    ...elevation.card,
  },
  mealImage: {
    width: 96,
    height: 96,
    borderRadius: radii.sm,
  },
  mealContent: { flex: 1, minHeight: 96, justifyContent: 'center', gap: spacing.xs },
  addMealButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.primary,
  },
  mealDescription: { lineHeight: 18 },
  foodCard: {
    flex: 1,
    minHeight: 256,
    padding: spacing.sm,
    gap: spacing.sm,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...elevation.card,
  },
  foodCopy: { minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingHorizontal: spacing.xs },
  foodName: { width: '100%', minHeight: 36, textAlign: 'center' },
  foodImage: {
    width: '100%',
    aspectRatio: 1.08,
    borderRadius: radii.md,
    backgroundColor: colors.background,
  },
  foodFooter: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 42, paddingHorizontal: spacing.xxs },
  foodMeta: { flex: 1, justifyContent: 'center', gap: spacing.xs },
  foodPrepTime: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  foodAddButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.primary,
  },
  offerCard: {
    height: 158,
    overflow: 'hidden',
    borderRadius: radii.lg,
    ...elevation.card,
  },
  offerGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  offerCopy: { flex: 1, alignItems: 'flex-start', gap: spacing.xs, paddingRight: spacing.sm },
  offerCode: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  offerFoodArt: { fontSize: 64 },
});
