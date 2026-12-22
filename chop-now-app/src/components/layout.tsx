import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useCustomer } from '../state/CustomerProvider';
import {
  ChevronDown,
  Heart,
  House,
  MapPin,
  ShoppingBag,
  TicketPercent,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import { AppText } from './AppText';
import { colors, iconSizes, radii, spacing, touchTargets } from '../constants/theme';

type SectionHeadingProps = {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onActionPress?: () => void;
};

export function SectionHeading({ title, subtitle, actionLabel, onActionPress }: SectionHeadingProps) {
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionTitleBlock}>
        <AppText size="h2" weight="bold">{title}</AppText>
        {subtitle ? <AppText color={colors.textSecondary} size="small">{subtitle}</AppText> : null}
      </View>
      {actionLabel && onActionPress ? (
        <Pressable accessibilityRole="button" onPress={onActionPress} hitSlop={8}>
          <AppText color={colors.primary} size="small" weight="semibold">{actionLabel}</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

type AppHeaderProps = {
  brand?: string;
  locationLabel: string;
  locationValue: string;
  locationIcon?: LucideIcon;
  onLocationPress?: () => void;
};

export function AppHeader({
  brand = 'CHOP-NOW',
  locationLabel,
  locationValue,
  locationIcon: LocationIcon = MapPin,
  onLocationPress,
}: AppHeaderProps) {
  const locationContent = (
    <>
      <View style={styles.locationPin}>
        <LocationIcon color={colors.primary} size={iconSizes.md} strokeWidth={2} />
      </View>
      <View style={styles.locationCopy}>
        <AppText color={colors.textSecondary} size="caption" weight="semibold">{locationLabel}</AppText>
        <AppText numberOfLines={1} size="small" weight="semibold">{locationValue}</AppText>
      </View>
      {onLocationPress ? <ChevronDown color={colors.textSecondary} size={iconSizes.sm} /> : null}
    </>
  );

  return (
    <View style={styles.appHeader}>
      <View style={styles.brandRow}>
        <AppText color={colors.primary} size="h3" weight="extrabold">{brand}</AppText>
        <View style={styles.brandAccent} />
      </View>
      {onLocationPress ? (
        <Pressable
          accessibilityLabel={`${locationLabel}: ${locationValue}`}
          accessibilityRole="button"
          onPress={onLocationPress}
          style={({ pressed }) => [styles.location, pressed && styles.pressedLocation]}
        >
          {locationContent}
        </Pressable>
      ) : (
        <View style={styles.location}>{locationContent}</View>
      )}
    </View>
  );
}

const tabIcons: Record<string, LucideIcon> = {
  index: House,
  saved: Heart,
  cart: ShoppingBag,
  offers: TicketPercent,
  profile: UserRound,
};

type BottomTabBarProps = {
  state: {
    index: number;
    routes: Array<{ key: string; name: string }>;
  };
  descriptors: Record<string, { options: { title?: string; href?: string | null } }>;
  navigateToTab: (routeKey: string) => void;
  insets: { bottom: number };
};

export function BottomTabBar({ state, descriptors, navigateToTab, insets }: BottomTabBarProps) {
  const { cart } = useCustomer();
  const cartItemCount = cart.reduce((total, line) => total + line.quantity, 0);

  return (
    <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
      {state.routes
        .map((route, index) => ({ route, index }))
        .filter(({ route }) => descriptors[route.key].options.href !== null)
        .map(({ route, index }) => {
        const focused = state.index === index;
        const Icon = tabIcons[route.name] ?? House;
        const title = descriptors[route.key].options.title ?? route.name;
        const color = focused ? colors.primary : colors.textSecondary;

        return (
          <Pressable
            accessibilityLabel={title}
            accessibilityRole="button"
            accessibilityState={{ selected: focused }}
            key={route.key}
            onPress={() => navigateToTab(route.key)}
            style={({ pressed }) => [styles.tabItem, pressed && styles.pressedTabItem]}
          >
            <View style={[styles.tabIconWrap, focused && styles.activeTabIconWrap]}>
              <Icon color={color} size={iconSizes.md} strokeWidth={focused ? 2.4 : 1.8} />
              {route.name === 'cart' && cartItemCount > 0 ? (
                <View style={styles.cartBadge}>
                  <AppText color={colors.surface} size="caption" weight="bold">
                    {cartItemCount > 99 ? '99+' : cartItemCount}
                  </AppText>
                </View>
              ) : null}
            </View>
            <AppText color={color} size="caption" weight={focused ? 'semibold' : 'medium'}>
              {title}
            </AppText>
          </Pressable>
        );
        })}
    </View>
  );
}

export function openRestaurant(id: string) {
  router.push({ pathname: '/restaurant/[id]', params: { id } });
}

const styles = StyleSheet.create({
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  sectionTitleBlock: { flex: 1, gap: spacing.xs },
  appHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  brandAccent: {
    width: 7,
    height: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  locationPin: {
    width: touchTargets.minimum,
    height: touchTargets.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.primaryTint,
  },
  locationCopy: { flex: 1, gap: spacing.xxs },
  pressedLocation: { opacity: 0.7 },
  tabBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 8,
  },
  tabItem: {
    minWidth: 64,
    minHeight: touchTargets.comfortable,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
  },
  tabIconWrap: {
    width: 38,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  activeTabIconWrap: { backgroundColor: colors.primaryTint },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -5,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxs,
    borderRadius: radii.pill,
    backgroundColor: colors.error,
  },
  pressedTabItem: { opacity: 0.7 },
});
