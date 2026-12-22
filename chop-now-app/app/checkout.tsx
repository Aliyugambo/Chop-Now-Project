import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { ArrowLeft, Banknote, CreditCard, MapPin, Store } from 'lucide-react-native';
import { createOrder } from '../src/api/orders';
import { initializePayment } from '../src/api/payments';
import { getApiErrorMessage } from '../src/api/client';
import { getRestaurant } from '../src/api/restaurants';
import { AppText } from '../src/components/AppText';
import { PriceText } from '../src/components/cards';
import { ErrorState, LoadingState } from '../src/components/feedback';
import { PrimaryButton } from '../src/components/controls';
import { ScreenContainer } from '../src/components/ScreenContainer';
import { colors, elevation, radii, spacing, typography } from '../src/constants/theme';
import { useCustomer } from '../src/state/CustomerProvider';
import type { Restaurant } from '../src/types/api';

type PaymentMethod = 'CASH' | 'CARD';
type OrderType = 'DELIVERY' | 'PICKUP';

export default function CheckoutScreen() {
  const { cart, user, clearCart } = useCustomer();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loadingRestaurant, setLoadingRestaurant] = useState(true);
  const [orderType, setOrderType] = useState<OrderType>('DELIVERY');
  const [address, setAddress] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingOnlineOrderId, setPendingOnlineOrderId] = useState<string | null>(null);
  const subtotal = cart.reduce((total, line) => total + line.item.price * line.quantity, 0);

  useEffect(() => {
    let active = true;
    const restaurantId = cart[0]?.restaurantId;

    async function loadRestaurant() {
      if (!restaurantId) {
        setRestaurant(null);
        setLoadingRestaurant(false);
        return;
      }

      setLoadingRestaurant(true);
      setError(null);
      try {
        const result = await getRestaurant(restaurantId);
        if (!active) return;
        setRestaurant(result);
        if (result.isDeliveryAvailable) setOrderType('DELIVERY');
        else if (result.isPickupAvailable) setOrderType('PICKUP');
        else setError('This restaurant currently offers neither delivery nor pickup.');
      } catch (loadError) {
        if (active) {
          setError(getApiErrorMessage(loadError, 'Restaurant availability could not be loaded.'));
        }
      } finally {
        if (active) setLoadingRestaurant(false);
      }
    }

    void loadRestaurant();
    return () => {
      active = false;
    };
  }, [cart]);

  const placeOrder = async () => {
    if (!user) {
      router.replace('/(auth)/sign-in');
      return;
    }
    if (orderType === 'DELIVERY' && !address.trim()) {
      setError('Enter a delivery address to continue.');
      return;
    }
    if (orderType === 'DELIVERY' && (!city.trim() || !state.trim())) {
      setError('Enter the delivery city and state to continue.');
      return;
    }
    if (orderType === 'DELIVERY' && !(recipientPhone.trim() || user.phone?.trim())) {
      setError('Enter a phone number for the delivery recipient.');
      return;
    }
    if (!cart.length || !restaurant) return;

    if (
      (orderType === 'DELIVERY' && !restaurant.isDeliveryAvailable)
      || (orderType === 'PICKUP' && !restaurant.isPickupAvailable)
    ) {
      setError(`This restaurant does not offer ${orderType.toLowerCase()}.`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      let orderId = paymentMethod === 'CARD' ? pendingOnlineOrderId : null;
      if (!orderId) {
        const order = await createOrder({
          orderType,
          ...(orderType === 'DELIVERY' ? {
            address: {
              recipientName: recipientName.trim() || `${user.firstName} ${user.lastName}`.trim(),
              recipientPhone: recipientPhone.trim() || user.phone || '',
              addressLine: address.trim(),
              city: city.trim(),
              state: state.trim(),
            },
          } : {}),
          items: cart.map(({ item, quantity }) => ({
            menuItemId: item.id,
            quantity,
            selectedModifiers: [],
          })),
          customerNote: [
            instructions.trim(),
            ...cart.map(({ item, specialNote }) => specialNote ? `${item.name}: ${specialNote}` : ''),
          ].filter(Boolean).join('\n') || undefined,
          paymentMethod,
        });
        orderId = order.id;
      }

      if (paymentMethod === 'CARD') {
        setPendingOnlineOrderId(orderId);
        const callbackUrl = Linking.createURL('/payment/callback');
        const payment = await initializePayment(orderId, callbackUrl);
        await Linking.openURL(payment.authorizationUrl);
        return;
      }

      await clearCart();
      router.replace('/orders');
    } catch (orderError) {
      setError(getApiErrorMessage(orderError, 'We could not place your order. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()} style={styles.backRow}>
            <ArrowLeft color={colors.primary} size={20} />
            <AppText color={colors.primary} weight="semibold">Back to cart</AppText>
          </Pressable>
          <AppText size="h1" weight="bold">Checkout</AppText>
          {!user ? (
            <ErrorState message="Sign in to place your order." onRetry={() => router.push('/(auth)/sign-in')} />
          ) : cart.length === 0 ? (
            <ErrorState message="Your cart is empty." onRetry={() => router.replace('/(tabs)/cart')} />
          ) : loadingRestaurant ? (
            <LoadingState message="Checking restaurant availability..." />
          ) : !restaurant ? (
            <ErrorState message={error ?? 'Restaurant availability could not be loaded.'} />
          ) : (
            <>
              <View style={styles.panel}>
                <AppText size="h3" weight="semibold">How would you like your order?</AppText>
                {restaurant.isDeliveryAvailable ? (
                  <PaymentOption
                    selected={orderType === 'DELIVERY'}
                    icon={<MapPin color={colors.primary} size={20} />}
                    label="Delivery"
                    onPress={() => setOrderType('DELIVERY')}
                  />
                ) : null}
                {restaurant.isPickupAvailable ? (
                  <PaymentOption
                    selected={orderType === 'PICKUP'}
                    icon={<Store color={colors.primary} size={20} />}
                    label="Pickup"
                    onPress={() => setOrderType('PICKUP')}
                  />
                ) : null}
              </View>

              {orderType === 'DELIVERY' ? (
                <View style={styles.panel}>
                  <View style={styles.sectionTitle}>
                    <MapPin color={colors.primary} size={20} />
                    <AppText size="h3" weight="semibold">Delivery address</AppText>
                  </View>
                  <TextInput
                    autoComplete="street-address"
                    multiline
                    onChangeText={setAddress}
                    placeholder="House number, street, area"
                    placeholderTextColor={colors.textSecondary}
                    style={[styles.input, styles.multiline]}
                    textAlignVertical="top"
                    value={address}
                  />
                  <TextInput
                    autoComplete="name"
                    onChangeText={setRecipientName}
                    placeholder={`Recipient name (${`${user.firstName} ${user.lastName}`.trim()})`}
                    placeholderTextColor={colors.textSecondary}
                    style={styles.input}
                    value={recipientName}
                  />
                  <TextInput
                    autoComplete="tel"
                    keyboardType="phone-pad"
                    onChangeText={setRecipientPhone}
                    placeholder={`Phone number${user.phone ? ` (${user.phone})` : ''}`}
                    placeholderTextColor={colors.textSecondary}
                    style={styles.input}
                    value={recipientPhone}
                  />
                  <TextInput
                    autoComplete="postal-address-locality"
                    onChangeText={setCity}
                    placeholder="City"
                    placeholderTextColor={colors.textSecondary}
                    style={styles.input}
                    value={city}
                  />
                  <TextInput
                    autoComplete="postal-address-region"
                    onChangeText={setState}
                    placeholder="State"
                    placeholderTextColor={colors.textSecondary}
                    style={styles.input}
                    value={state}
                  />
                </View>
              ) : (
                <View style={styles.panel}>
                  <AppText size="h3" weight="semibold">Pickup from</AppText>
                  <AppText color={colors.textSecondary}>
                    {restaurant.name} · {restaurant.addressLine}, {restaurant.city}
                  </AppText>
                </View>
              )}

              <View style={styles.panel}>
                <AppText size="h3" weight="semibold">Payment method</AppText>
                <PaymentOption
                  selected={paymentMethod === 'CASH'}
                  icon={<Banknote color={colors.primary} size={20} />}
                  label={orderType === 'DELIVERY' ? 'Cash on delivery' : 'Cash at pickup'}
                  onPress={() => setPaymentMethod('CASH')}
                />
                <PaymentOption
                  selected={paymentMethod === 'CARD'}
                  icon={<CreditCard color={colors.primary} size={20} />}
                  label="Pay online (card / bank transfer)"
                  onPress={() => setPaymentMethod('CARD')}
                />
              </View>

              <View style={styles.panel}>
                <AppText size="h3" weight="semibold">
                  {orderType === 'DELIVERY' ? 'Delivery instructions' : 'Order instructions'}
                </AppText>
                <TextInput
                  onChangeText={setInstructions}
                  placeholder="Anything the rider should know? (optional)"
                  placeholderTextColor={colors.textSecondary}
                  style={styles.input}
                  value={instructions}
                />
              </View>

              <View style={styles.summary}>
                <View style={styles.summaryRow}>
                  <AppText color={colors.textSecondary}>Items subtotal</AppText>
                  <PriceText amount={subtotal} />
                </View>
                <AppText color={colors.textSecondary} size="small">
                  {orderType === 'DELIVERY'
                    ? 'Delivery fee and tax are added by the restaurant at order time.'
                    : 'Final charges are calculated when you place the order.'}
                </AppText>
              </View>
              {error ? <ErrorState message={error} /> : null}
              <PrimaryButton
                disabled={loading || (!restaurant.isDeliveryAvailable && !restaurant.isPickupAvailable)}
                onPress={() => void placeOrder()}
              >
                {loading ? 'Placing order...' : 'Place order'}
              </PrimaryButton>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

function PaymentOption({
  selected,
  icon,
  label,
  onPress,
}: {
  selected: boolean;
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.paymentOption, selected && styles.selectedPaymentOption]}>
      {icon}
      <AppText style={styles.paymentLabel} weight={selected ? 'semibold' : 'medium'}>{label}</AppText>
      <View style={[styles.radio, selected && styles.radioSelected]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, padding: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.md },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  panel: { padding: spacing.md, gap: spacing.md, borderRadius: radii.lg, backgroundColor: colors.surface, ...elevation.card },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: { minHeight: 52, paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderRadius: radii.md, color: colors.textPrimary, backgroundColor: colors.background, fontSize: typography.sizes.body },
  multiline: { minHeight: 96 },
  paymentOption: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.md, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border },
  selectedPaymentOption: { borderColor: colors.primary, backgroundColor: colors.primaryTint },
  paymentLabel: { flex: 1 },
  radio: { width: 20, height: 20, borderRadius: radii.pill, borderWidth: 1.5, borderColor: colors.border },
  radioSelected: { borderWidth: 6, borderColor: colors.primary },
  summary: { padding: spacing.md, gap: spacing.sm, borderRadius: radii.md, backgroundColor: colors.primaryTint },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
