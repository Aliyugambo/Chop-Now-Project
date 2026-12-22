import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react-native';
import { AppText } from '../../src/components/AppText';
import { EmptyState } from '../../src/components/feedback';
import { PrimaryButton } from '../../src/components/controls';
import { AppHeader } from '../../src/components/layout';
import { PriceText } from '../../src/components/cards';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { colors, elevation, radii, spacing } from '../../src/constants/theme';
import { useCustomer } from '../../src/state/CustomerProvider';

export default function CartScreen() {
  const { cart, updateCartQuantity, removeFromCart, user } = useCustomer();
  const subtotal = cart.reduce((total, line) => total + line.item.price * line.quantity, 0);

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.content}>
        <AppHeader locationLabel="READY WHEN YOU ARE" locationValue="Your shopping bag" />
        <View style={styles.headingRow}>
          <AppText size="h1" weight="bold">Your cart</AppText>
          {cart.length ? <AppText color={colors.textSecondary}>{cart.length} {cart.length === 1 ? 'item' : 'items'}</AppText> : null}
        </View>

        {cart.length === 0 ? (
          <EmptyState
            title="Your cart is waiting"
            description="Find something delicious and add it here."
            icon={ShoppingBag}
            actionLabel="Explore restaurants"
            onAction={() => router.replace('/(tabs)')}
          />
        ) : (
          <>
            <View style={styles.cartList}>
              {cart.map((line) => (
                <View key={line.item.id} style={styles.cartLine}>
                  <View style={styles.productImage}>
                    {line.item.imageUrl
                      ? <Image source={{ uri: line.item.imageUrl }} style={styles.image} />
                      : <ShoppingBag color={colors.primary} size={24} />}
                  </View>
                  <View style={styles.lineDetails}>
                    <AppText numberOfLines={1} size="h3" weight="semibold">{line.item.name}</AppText>
                    <PriceText amount={line.item.price} />
                    <View style={styles.quantityRow}>
                      <Pressable
                        accessibilityLabel={`Remove one ${line.item.name}`}
                        onPress={() => void updateCartQuantity(line.item.id, line.quantity - 1)}
                        style={styles.quantityButton}
                      >
                        <Minus color={colors.primary} size={16} />
                      </Pressable>
                      <AppText weight="semibold">{line.quantity}</AppText>
                      <Pressable
                        accessibilityLabel={`Add one ${line.item.name}`}
                        onPress={() => void updateCartQuantity(line.item.id, line.quantity + 1)}
                        style={styles.quantityButton}
                      >
                        <Plus color={colors.primary} size={16} />
                      </Pressable>
                    </View>
                  </View>
                  <Pressable accessibilityLabel={`Remove ${line.item.name}`} onPress={() => void removeFromCart(line.item.id)} hitSlop={8}>
                    <Trash2 color={colors.textSecondary} size={19} />
                  </Pressable>
                </View>
              ))}
            </View>

            <View style={styles.summary}>
              <View style={styles.summaryRow}>
                <AppText color={colors.textSecondary}>Subtotal</AppText>
                <PriceText amount={subtotal} />
              </View>
              <AppText color={colors.textSecondary} size="small">
                Delivery and tax are calculated when your order is placed.
              </AppText>
              <PrimaryButton onPress={() => router.push(user ? '/checkout' : '/(auth)/sign-in')}>
                {user ? 'Continue to checkout' : 'Sign in to checkout'}
              </PrimaryButton>
            </View>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingBottom: spacing.xxxl },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  cartList: { gap: spacing.md, paddingHorizontal: spacing.lg },
  cartLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...elevation.card,
  },
  productImage: { width: 76, height: 76, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: radii.md, backgroundColor: colors.primaryTint },
  image: { width: '100%', height: '100%' },
  lineDetails: { flex: 1, gap: spacing.xs },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  quantityButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill, backgroundColor: colors.primaryTint },
  summary: { margin: spacing.lg, marginTop: spacing.xl, padding: spacing.lg, gap: spacing.md, borderRadius: radii.lg, backgroundColor: colors.surface, ...elevation.card },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
