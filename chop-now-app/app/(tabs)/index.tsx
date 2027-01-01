import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Bell, ChevronDown, Clock3, MapPin, Repeat2, Star, UserRound } from 'lucide-react-native';
import { listMyAddresses } from '../../src/api/addresses';
import { getApiErrorMessage } from '../../src/api/client';
import { listOffers } from '../../src/api/offers';
import { getRestaurantMenus, listAllRestaurants } from '../../src/api/restaurants';
import { listMyOrders } from '../../src/api/orders';
import { AppText } from '../../src/components/AppText';
import { ImagePlaceholder } from '../../src/components/feedback';
import { FoodGridCard, OfferCard } from '../../src/components/cards';
import { SectionHeading } from '../../src/components/layout';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { colors, elevation, iconSizes, radii, spacing } from '../../src/constants/theme';
import { formatNGN } from '../../src/utils/currency';
import { useCustomer } from '../../src/state/CustomerProvider';
import type { DeliveryAddress, MenuItem, Offer, Order, Restaurant } from '../../src/types/api';

type FoodListing = {
  item: MenuItem;
  restaurant: Restaurant;
};

const FEATURED_CATEGORIES = [
  { name: 'Burger', emoji: '🍔' },
  { name: 'Pizza', emoji: '🍕' },
  { name: 'Sushi', emoji: '🍣' },
  { name: 'Chicken', emoji: '🍗' },
  { name: 'Drinks', emoji: '🥤' },
  { name: 'Dessert', emoji: '🍰' },
];

function getCategoryEmoji(category: string) {
  const normalized = category.toLocaleLowerCase();
  if (/burger|sandwich/.test(normalized)) return '🍔';
  if (/pizza|italian/.test(normalized)) return '🍕';
  if (/sushi|seafood|fish/.test(normalized)) return '🍣';
  if (/chicken|grill|bbq/.test(normalized)) return '🍗';
  if (/drink|beverage|juice|coffee/.test(normalized)) return '🥤';
  if (/dessert|sweet|cake/.test(normalized)) return '🍰';
  return '🍽️';
}

function formatOrderAge(createdAt: string) {
  const elapsedDays = Math.floor((Date.now() - new Date(createdAt).getTime()) / 86_400_000);
  if (elapsedDays < 1) return 'Today';
  if (elapsedDays === 1) return 'Yesterday';
  if (elapsedDays < 7) return `${elapsedDays} days ago`;
  return new Date(createdAt).toLocaleDateString();
}

function categoryMatches(listing: FoodListing, category: string) {
  const normalized = category.toLocaleLowerCase();
  return (listing.item.categoryName ?? '').toLocaleLowerCase().includes(normalized)
    || listing.item.name.toLocaleLowerCase().includes(normalized)
    || listing.restaurant.name.toLocaleLowerCase().includes(normalized);
}

export default function Home() {
  const { width } = useWindowDimensions();
  const { user, addToCart } = useCustomer();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [food, setFood] = useState<FoodListing[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMenus, setLoadingMenus] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [addingItemId, setAddingItemId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [offersError, setOffersError] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const loadMenus = useCallback(async (availableRestaurants: Restaurant[]) => {
    setLoadingMenus(true);
    setMenuError(null);
    try {
      const menuResults = await Promise.allSettled(
        availableRestaurants.map(async (restaurant) => {
          const items = await getRestaurantMenus(restaurant.id);
          return items.map((item) => ({ item, restaurant }));
        }),
      );
      const availableFood: FoodListing[] = [];
      const failedMenu = menuResults.find((result) => result.status === 'rejected');
      for (const result of menuResults) {
        if (result.status === 'fulfilled') availableFood.push(...result.value);
      }
      setFood(availableFood);
      if (failedMenu?.status === 'rejected') {
        setMenuError(getApiErrorMessage(failedMenu.reason, 'Some restaurant menus could not be loaded.'));
      }
    } finally {
      setLoadingMenus(false);
    }
  }, []);

  const loadHome = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    setMenuError(null);

    try {
      const [restaurantsResult, offersResult, ordersResult, addressResult] = await Promise.allSettled([
        listAllRestaurants(),
        listOffers(),
        user ? listMyOrders(1, 5) : Promise.resolve([] as Order[]),
        user ? listMyAddresses() : Promise.resolve([] as DeliveryAddress[]),
      ]);

      if (restaurantsResult.status === 'rejected') throw restaurantsResult.reason;

      const availableRestaurants = restaurantsResult.value;
      setRestaurants(availableRestaurants);
      void loadMenus(availableRestaurants);

      if (offersResult.status === 'fulfilled') {
        setOffers(offersResult.value);
        setOffersError(null);
      } else {
        setOffers([]);
        setOffersError(getApiErrorMessage(offersResult.reason, 'Offers could not be loaded.'));
      }

      if (ordersResult.status === 'fulfilled') {
        setOrders(ordersResult.value);
        setOrdersError(null);
      } else {
        setOrders([]);
        setOrdersError(getApiErrorMessage(ordersResult.reason, 'Your recent orders could not be loaded.'));
      }

      if (addressResult.status === 'fulfilled') {
        setAddresses(addressResult.value);
        setAddressError(null);
      } else {
        setAddresses([]);
        setAddressError(getApiErrorMessage(addressResult.reason, 'Your delivery address could not be loaded.'));
      }

    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'The home page could not be loaded.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadMenus, user]);

  useEffect(() => {
    void loadHome();
  }, [loadHome]);

  const categories = useMemo(() => {
    const dataCategories = food
      .map(({ item }) => item.categoryName?.trim())
      .filter((category): category is string => Boolean(category));
    const names = new Set([...FEATURED_CATEGORIES.map(({ name }) => name), ...dataCategories]);
    return Array.from(names);
  }, [food]);

  const visibleRestaurants = useMemo(() => {
    if (selectedCategory === 'All') return restaurants;
    const matchingRestaurantIds = new Set(
      food
        .filter((listing) => categoryMatches(listing, selectedCategory))
        .map(({ restaurant }) => restaurant.id),
    );
    return restaurants.filter((restaurant) => matchingRestaurantIds.has(restaurant.id));
  }, [food, restaurants, selectedCategory]);

  const location = addresses.find((address) => address.isDefault) ?? addresses[0];
  const locationText = location
    ? `${location.label || location.addressLine}, ${location.city}`
    : addressError
      ? 'Delivery address unavailable'
      : 'Add your delivery address';

  const openOffers = () => router.push('/(tabs)/offers');
  const openSearch = () => router.push('/(tabs)/search');
  const openOrders = () => router.push('/orders');

  const repeatOrder = (order: Order) => {
    const firstItem = order.items[0];
    if (!firstItem) {
      Alert.alert('No items to reorder', 'This order does not contain any reorderable items.');
      return;
    }
    const listing = food.find(({ item }) => item.id === firstItem.menuItemId);
    if (!listing) {
      Alert.alert('Item unavailable', 'This item is no longer available. Browse the restaurant menu for current options.');
      return;
    }
    void addToCart(listing.item, order.restaurant.id)
      .then(() => router.push('/(tabs)/cart'))
      .catch((addError: unknown) => {
        Alert.alert('Could not add item', getApiErrorMessage(addError, 'Please try again. Clear your cart if it contains another restaurant.'));
      });
  };

  const addMenuItem = async ({ item, restaurant }: FoodListing) => {
    setAddingItemId(item.id);
    try {
      await addToCart(item, restaurant.id);
    } catch (addError) {
      Alert.alert(
        'Could not add item',
        getApiErrorMessage(addError, 'Please try again. Clear your cart if it contains another restaurant.'),
      );
    } finally {
      setAddingItemId(null);
    }
  };

  const displayedOffers = offers.slice(0, 5);
  const displayedRestaurants = visibleRestaurants.slice(0, 10);

  return (
    <ScreenContainer style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadHome(true)}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={['#345311', '#639B20', colors.primary]}
          end={{ x: 1, y: 0.6 }}
          start={{ x: 0, y: 0 }}
          style={styles.header}
        >
          <Pressable
            accessibilityLabel="Open profile"
            accessibilityRole="button"
            onPress={() => router.push('/(tabs)/profile')}
            style={styles.avatar}
          >
            {user?.firstName
              ? <AppText color={colors.secondary} size="h3" weight="bold">{user.firstName.slice(0, 1).toUpperCase()}</AppText>
              : <UserRound color={colors.secondary} size={iconSizes.md} />}
          </Pressable>
          <Pressable
            accessibilityLabel={`Deliver to ${locationText}`}
            accessibilityRole="button"
            onPress={() => router.push(user ? '/(tabs)/profile' : '/(auth)/sign-in')}
            style={styles.location}
          >
            <View style={styles.locationLabel}>
              <MapPin color="#D7F274" size={iconSizes.xs} fill="#D7F274" />
              <AppText color="#E5F4CC" size="caption" weight="semibold">Deliver to</AppText>
            </View>
            <View style={styles.locationValue}>
              <AppText color={colors.surface} numberOfLines={1} size="body" weight="bold">
                {locationText}
              </AppText>
              <ChevronDown color={colors.surface} size={iconSizes.sm} />
            </View>
          </Pressable>
          <Pressable
            accessibilityLabel="View order history"
            accessibilityRole="button"
            onPress={openOrders}
            style={styles.notificationButton}
          >
            <Bell color={colors.surface} size={iconSizes.md} />
            <View style={styles.notificationDot} />
          </Pressable>
        </LinearGradient>

        <View style={styles.pageBody}>
          <Pressable
            accessibilityLabel="Browse meals and restaurants"
            accessibilityRole="button"
            onPress={openSearch}
            style={({ pressed }) => [styles.promoPressable, pressed && styles.pressed]}
          >
            <LinearGradient
              colors={['#A6D84A', '#70B62E', '#3E7519']}
              end={{ x: 1, y: 1 }}
              start={{ x: 0, y: 0 }}
              style={[styles.promo, { width: width - spacing.lg * 2 }]}
            >
              <View style={styles.promoDecorationOne} />
              <View style={styles.promoDecorationTwo} />
              <View style={styles.promoCopy}>
                <AppText color="#FFF8D6" size="caption" weight="bold">CHOP NOW SPECIAL</AppText>
                <AppText color={colors.surface} size="h1" weight="extrabold" style={styles.promoTitle}>
                  FRESH & FAST
                </AppText>
                <AppText color="#F1F8DB" size="small" weight="semibold">
                  Your next favourite meal is one tap away.
                </AppText>
                <View style={styles.promoButton}>
                  <AppText color="#3D671B" size="caption" weight="extrabold">ORDER NOW</AppText>
                </View>
              </View>
              <View style={styles.promoArt}>
                <Text style={{ fontSize: Math.min(width * 0.22, 94) }}>🛵</Text>
                <Text style={styles.promoFood}>🍔 🍟</Text>
              </View>
            </LinearGradient>
          </Pressable>

          <View style={styles.section}>
            <SectionHeading
              title="Categories"
              actionLabel="See All"
              onActionPress={openSearch}
            />
            <ScrollView
              contentContainerStyle={styles.categoryList}
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              <CategoryCard
                label="All"
                emoji="🍱"
                selected={selectedCategory === 'All'}
                onPress={() => setSelectedCategory('All')}
              />
              {categories.map((category) => (
                <CategoryCard
                  key={category}
                  label={category}
                  emoji={FEATURED_CATEGORIES.find(({ name }) => name === category)?.emoji ?? getCategoryEmoji(category)}
                  selected={selectedCategory === category}
                  onPress={() => setSelectedCategory(category)}
                />
              ))}
            </ScrollView>
          </View>

          <View style={styles.section}>
            <SectionHeading title="Order again" />
            {ordersError ? (
              <AppText color={colors.textSecondary} size="small">{ordersError}</AppText>
            ) : orders.length ? (
              <ScrollView
                contentContainerStyle={styles.horizontalList}
                horizontal
                showsHorizontalScrollIndicator={false}
              >
                {orders.map((order) => {
                  const item = order.items[0];
                  return (
                    <View key={order.id} style={styles.recentOrder}>
                      <Pressable
                        accessibilityLabel={`View order from ${order.restaurant.name}`}
                        accessibilityRole="button"
                        onPress={openOrders}
                        style={styles.recentOrderDetails}
                      >
                        <ImagePlaceholder
                          accessibilityLabel={item ? `${item.name} from your last order` : 'Previous order'}
                          style={styles.recentOrderImage}
                          uri={item?.imageUrl}
                        />
                        <View style={styles.recentOrderCopy}>
                          <AppText numberOfLines={1} size="body" weight="semibold">
                            {item?.name ?? order.restaurant.name}
                          </AppText>
                          <AppText color={colors.textSecondary} numberOfLines={1} size="small">
                            {formatOrderAge(order.createdAt)} · {formatNGN(order.totals.total)}
                          </AppText>
                        </View>
                      </Pressable>
                      <Pressable
                        accessibilityLabel={`Add ${item?.name ?? 'order item'} again`}
                        accessibilityRole="button"
                        disabled={!item}
                        onPress={() => repeatOrder(order)}
                        style={styles.repeatButton}
                      >
                        <Repeat2 color={colors.primary} size={iconSizes.sm} />
                      </Pressable>
                    </View>
                  );
                })}
              </ScrollView>
            ) : loading ? (
              <View style={styles.emptyHorizontalCard}>
                <AppText color={colors.textSecondary} size="small">Loading recent orders...</AppText>
              </View>
            ) : (
              <Pressable onPress={user ? openOrders : () => router.push('/(auth)/sign-in')} style={styles.emptyHorizontalCard}>
                <Text style={styles.emptyCardEmoji}>🍽️</Text>
                <View style={styles.recentOrderCopy}>
                  <AppText size="body" weight="semibold">{user ? 'Your next favourite is waiting' : 'Sign in to see past orders'}</AppText>
                  <AppText color={colors.textSecondary} size="small">{user ? 'Your recent orders will show here' : 'Order again with one tap'}</AppText>
                </View>
              </Pressable>
            )}
          </View>

          <View style={styles.section}>
            <SectionHeading
              title="Deals for you"
              actionLabel="See All"
              onActionPress={openOffers}
            />
            {offersError ? (
              <AppText color={colors.textSecondary} size="small">{offersError}</AppText>
            ) : displayedOffers.length ? (
              <ScrollView
                contentContainerStyle={styles.horizontalList}
                horizontal
                showsHorizontalScrollIndicator={false}
              >
                {displayedOffers.map((offer) => (
                  <View key={offer.id} style={styles.offerCard}>
                    <OfferCard
                      offer={offer}
                      onPress={() => Alert.alert('Offer code', `Apply ${offer.code} at checkout.`)}
                    />
                  </View>
                ))}
              </ScrollView>
            ) : (
              <Pressable onPress={openOffers} style={styles.emptyDeals}>
                <View>
                  <AppText color="#E6E7D6" size="caption" weight="semibold">CHOP NOW OFFERS</AppText>
                  <AppText color={colors.surface} size="h2" weight="bold">Deals are cooking</AppText>
                  <AppText color="#D9E7C3" size="small">New savings will appear here.</AppText>
                </View>
                <Text style={styles.emptyCardEmoji}>🎁</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.section}>
            <SectionHeading
              title="All menu items"
              subtitle="Explore dishes from every restaurant"
            />
            {error ? (
              <ErrorPanel message={error} onRetry={() => void loadHome()} />
            ) : food.length ? (
              <View style={styles.foodGrid}>
                {Array.from({ length: Math.ceil(food.length / 2) }, (_, rowIndex) => {
                  const row = food.slice(rowIndex * 2, rowIndex * 2 + 2);
                  return (
                    <View key={row[0].item.id} style={styles.foodGridRow}>
                      {row.map((listing) => (
                        <View key={listing.item.id} style={styles.foodGridItem}>
                          <FoodGridCard
                            item={listing.item}
                            restaurantName={listing.restaurant.name}
                            preparationTime={listing.restaurant.preparationTime}
                            isAdding={addingItemId === listing.item.id}
                            onAdd={() => void addMenuItem(listing)}
                          />
                        </View>
                      ))}
                      {row.length === 1 ? <View style={styles.foodGridItem} /> : null}
                    </View>
                  );
                })}
              </View>
            ) : loadingMenus ? (
              <View style={styles.emptyHorizontalCard}>
                <AppText color={colors.textSecondary} size="small">Loading menu items...</AppText>
              </View>
            ) : (
              <View style={styles.emptyHorizontalCard}>
                <AppText color={colors.textSecondary} size="small">
                  {menuError ?? 'No menu items are available right now.'}
                </AppText>
              </View>
            )}
            {menuError && food.length ? (
              <AppText color={colors.textSecondary} size="small">{menuError}</AppText>
            ) : null}
          </View>

          <View style={styles.section}>
            <SectionHeading
              title={selectedCategory === 'All' ? 'Popular restaurants near you' : `${selectedCategory} near you`}
              actionLabel="See All"
              onActionPress={openSearch}
            />
            {error ? (
              <ErrorPanel message={error} onRetry={() => void loadHome()} />
            ) : displayedRestaurants.length ? (
              <ScrollView
                contentContainerStyle={styles.horizontalList}
                horizontal
                showsHorizontalScrollIndicator={false}
              >
                {displayedRestaurants.map((restaurant) => (
                  <NearbyRestaurantCard
                    key={restaurant.id}
                    restaurant={restaurant}
                    onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: restaurant.id } })}
                  />
                ))}
              </ScrollView>
            ) : loading ? (
              <View style={styles.emptyHorizontalCard}>
                <AppText color={colors.textSecondary} size="small">Finding nearby restaurants...</AppText>
              </View>
            ) : (
              <View style={styles.emptyHorizontalCard}>
                <AppText color={colors.textSecondary} size="small">
                  {selectedCategory === 'All'
                    ? 'No restaurants are available yet.'
                    : `No restaurants have ${selectedCategory.toLocaleLowerCase()} items yet.`}
                </AppText>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

function CategoryCard({
  label,
  emoji,
  selected,
  onPress,
}: {
  label: string;
  emoji: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.categoryCard,
        selected && styles.selectedCategoryCard,
        pressed && styles.pressed,
      ]}
    >
      <Text style={styles.categoryEmoji}>{emoji}</Text>
      <AppText color={selected ? colors.surface : colors.textPrimary} size="small" weight="semibold">
        {label}
      </AppText>
    </Pressable>
  );
}

function NearbyRestaurantCard({
  restaurant,
  onPress,
}: {
  restaurant: Restaurant;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={`View ${restaurant.name}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.restaurantCard, pressed && styles.pressed]}
    >
      <ImagePlaceholder
        accessibilityLabel={`${restaurant.name} restaurant`}
        style={styles.restaurantImage}
        uri={restaurant.coverImage || restaurant.logo}
      />
      <View style={styles.restaurantInfo}>
        <View style={styles.restaurantNameRow}>
          <AppText numberOfLines={1} size="body" weight="semibold" style={styles.restaurantName}>
            {restaurant.name}
          </AppText>
          <View style={styles.rating}>
            <Star color="#E8A52E" fill="#E8A52E" size={13} />
            <AppText size="caption" weight="semibold">{restaurant.rating.toFixed(1)}</AppText>
          </View>
        </View>
        <View style={styles.restaurantMeta}>
          <Clock3 color={colors.textSecondary} size={13} />
          <AppText color={colors.textSecondary} size="caption">
            {restaurant.preparationTime ?? 30} min
          </AppText>
          <AppText color={colors.textSecondary} size="caption">·</AppText>
          <AppText color={colors.textSecondary} numberOfLines={1} size="caption" style={styles.restaurantFee}>
            {restaurant.isDeliveryAvailable ? `Delivery ${formatNGN(restaurant.deliveryFee)}` : 'Pickup'}
          </AppText>
        </View>
      </View>
    </Pressable>
  );
}

function ErrorPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onRetry} style={styles.emptyHorizontalCard}>
      <AppText color={colors.error} size="small">{message} Tap to retry.</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background },
  content: { paddingBottom: spacing.xl },
  header: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  avatar: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: '#E5F4CC',
    backgroundColor: colors.surface,
  },
  location: { flex: 1, gap: spacing.xxs },
  locationLabel: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  locationValue: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  notificationButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  notificationDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: '#F04B4B',
    borderWidth: 1,
    borderColor: colors.surface,
  },
  pageBody: { gap: spacing.lg, paddingTop: spacing.md },
  promoPressable: { alignSelf: 'center', borderRadius: radii.xl },
  promo: {
    minHeight: 164,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    borderRadius: radii.xl,
    padding: spacing.md,
  },
  promoCopy: { zIndex: 1, flex: 1, alignItems: 'flex-start', gap: spacing.xs },
  promoTitle: { fontSize: 27, lineHeight: 31 },
  promoButton: {
    minHeight: 30,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: '#F7E74B',
  },
  promoArt: { alignItems: 'center', justifyContent: 'center', width: '39%' },
  promoFood: { marginTop: -spacing.sm, fontSize: 21 },
  promoDecorationOne: {
    position: 'absolute',
    top: -34,
    right: '22%',
    width: 132,
    height: 132,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(238,247,99,0.2)',
  },
  promoDecorationTwo: {
    position: 'absolute',
    bottom: -44,
    right: -14,
    width: 164,
    height: 120,
    borderRadius: 80,
    backgroundColor: 'rgba(31,83,21,0.26)',
  },
  section: { gap: spacing.sm, marginHorizontal: spacing.lg },
  categoryList: { gap: spacing.sm, paddingVertical: spacing.xs },
  categoryCard: {
    width: 78,
    height: 94,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...elevation.card,
  },
  selectedCategoryCard: { backgroundColor: colors.secondary },
  categoryEmoji: { fontSize: 38 },
  horizontalList: { gap: spacing.sm, paddingVertical: spacing.xs },
  foodGrid: { gap: spacing.sm },
  foodGridRow: { flexDirection: 'row', gap: spacing.sm },
  foodGridItem: { flex: 1, minWidth: 0 },
  recentOrder: {
    width: 286,
    minHeight: 92,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...elevation.card,
  },
  recentOrderDetails: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  recentOrderImage: { width: 62, height: 62, borderRadius: radii.md },
  recentOrderCopy: { flex: 1, gap: spacing.xs },
  repeatButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.primaryTint,
  },
  emptyHorizontalCard: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...elevation.card,
  },
  emptyCardEmoji: { fontSize: 34 },
  offerCard: { width: 310 },
  emptyDeals: {
    minHeight: 130,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: '#30291E',
  },
  restaurantCard: {
    width: 238,
    overflow: 'hidden',
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...elevation.card,
  },
  restaurantImage: { width: '100%', height: 118 },
  restaurantInfo: { gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  restaurantNameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  restaurantName: { flex: 1 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  restaurantMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  restaurantFee: { flex: 1 },
  pressed: { opacity: 0.83, transform: [{ scale: 0.99 }] },
});
