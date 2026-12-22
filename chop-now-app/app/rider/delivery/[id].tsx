import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, MapPin, Phone, Store } from 'lucide-react-native';
import { getApiErrorMessage } from '../../../src/api/client';
import {
  acceptDelivery,
  arriveAtRestaurant,
  completeDelivery,
  getDeliveries,
  pickupDelivery,
  startDelivery,
  type Delivery,
} from '../../../src/api/rider';
import { AppText } from '../../../src/components/AppText';
import { DeliveryMap } from '../../../src/components/DeliveryMap';
import { PrimaryButton } from '../../../src/components/controls';
import { ScreenContainer } from '../../../src/components/ScreenContainer';
import { colors, elevation, radii, spacing } from '../../../src/constants/theme';

export default function RiderDeliveryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const deliveries = await getDeliveries();
      setDelivery(deliveries.find((entry) => entry.id === id) ?? null);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Could not load this delivery.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      try {
        const deliveries = await getDeliveries();
        if (active) setDelivery(deliveries.find((entry) => entry.id === id) ?? null);
      } catch (loadError) {
        if (active) setError(getApiErrorMessage(loadError, 'Could not load this delivery.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    void hydrate();
    return () => { active = false; };
  }, [id]);

  const advance = async () => {
    if (!delivery) return;
    setSaving(true);
    setError(null);
    try {
      if (delivery.status === 'ASSIGNED') await acceptDelivery(delivery.id);
      else if (delivery.status === 'ACCEPTED') await arriveAtRestaurant(delivery.id);
      else if (delivery.status === 'ARRIVED_AT_RESTAURANT') await pickupDelivery(delivery.id);
      else if (delivery.status === 'PICKED_UP') await startDelivery(delivery.id);
      else if (delivery.status === 'OUT_FOR_DELIVERY') await completeDelivery(delivery.id);
      await load();
    } catch (actionError) {
      setError(getApiErrorMessage(actionError, 'Could not update delivery.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <ScreenContainer>
        <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>
      </ScreenContainer>
    );
  }
  if (!delivery) {
    return (
      <ScreenContainer>
        <View style={styles.center}><AppText color={colors.error}>Delivery not found.</AppText></View>
      </ScreenContainer>
    );
  }

  const address = delivery.order.addressSnapshot;
  const action = nextAction(delivery.status);
  const isCustomerStage = ['PICKED_UP', 'OUT_FOR_DELIVERY'].includes(delivery.status);
  const destination = isCustomerStage
    ? address?.latitude != null && address.longitude != null
      ? { latitude: address.latitude, longitude: address.longitude }
      : null
    : delivery.order.restaurant.latitude != null && delivery.order.restaurant.longitude != null
      ? {
          latitude: delivery.order.restaurant.latitude,
          longitude: delivery.order.restaurant.longitude,
        }
      : null;
  const destinationAddress = isCustomerStage
    ? address
      ? `${address.addressLine}, ${address.city}, ${address.state}`
      : ''
    : `${delivery.order.restaurant.addressLine}, ${delivery.order.restaurant.city}, ${delivery.order.restaurant.state}`;
  const destinationLabel = isCustomerStage
    ? address ? `${address.recipientName} · ${address.addressLine}` : 'Customer address'
    : delivery.order.restaurant.name;

  return (
    <ScreenContainer>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()}><ArrowLeft color={colors.textPrimary} size={24} /></Pressable>
        <AppText size="h3" weight="semibold">Order #{delivery.order.orderNumber}</AppText>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.statusCard}>
          <AppText color={colors.surface} size="caption">Current status</AppText>
          <AppText color={colors.surface} size="h2" weight="bold">
            {delivery.status.replace(/_/g, ' ')}
          </AppText>
        </View>
        {delivery.status !== 'DELIVERED' ? (
          <DeliveryMap
            key={destinationLabel}
            deliveryId={delivery.id}
            destination={destination}
            destinationAddress={destinationAddress}
            destinationLabel={destinationLabel}
          />
        ) : null}
        <View style={styles.card}>
          <AppText size="h3" weight="semibold">Pickup</AppText>
          <View style={styles.row}>
            <Store color={colors.primary} size={20} />
            <AppText style={styles.rowText}>{delivery.order.restaurant.name}</AppText>
          </View>
          {delivery.order.restaurant.phone ? (
            <View style={styles.row}>
              <Phone color={colors.primary} size={20} />
              <AppText style={styles.rowText}>{delivery.order.restaurant.phone}</AppText>
            </View>
          ) : null}
        </View>
        <View style={styles.card}>
          <AppText size="h3" weight="semibold">Customer delivery</AppText>
          <View style={styles.row}>
            <MapPin color={colors.primary} size={20} />
            <AppText style={styles.rowText}>
              {address
                ? `${address.recipientName}, ${address.addressLine}, ${address.city}, ${address.state}`
                : 'Address unavailable'}
            </AppText>
          </View>
          {address?.recipientPhone ? (
            <View style={styles.row}>
              <Phone color={colors.primary} size={20} />
              <AppText style={styles.rowText}>{address.recipientPhone}</AppText>
            </View>
          ) : null}
          {delivery.order.customerNote ? (
            <AppText color={colors.warning} style={styles.note}>
              Note: {delivery.order.customerNote}
            </AppText>
          ) : null}
        </View>
        <View style={styles.card}>
          <AppText size="h3" weight="semibold">Items</AppText>
          {delivery.order.items.map((item, index) => (
            <AppText key={`${item.name}-${index}`}>
              {item.quantity} × {item.name}
            </AppText>
          ))}
        </View>
        {error ? <AppText color={colors.error}>{error}</AppText> : null}
        {action ? (
          <PrimaryButton disabled={saving} onPress={() => void advance()}>
            {saving ? 'Updating...' : action}
          </PrimaryButton>
        ) : (
          <AppText color={colors.success} weight="semibold" style={styles.complete}>
            Delivery completed
          </AppText>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

function nextAction(status: Delivery['status']) {
  if (status === 'ASSIGNED') return 'Accept delivery';
  if (status === 'ACCEPTED') return 'Arrived at restaurant';
  if (status === 'ARRIVED_AT_RESTAURANT') return 'Confirm pickup';
  if (status === 'PICKED_UP') return 'Start delivery';
  if (status === 'OUT_FOR_DELIVERY') return 'Mark delivered';
  return null;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  content: { padding: spacing.lg, gap: spacing.md },
  statusCard: {
    backgroundColor: colors.secondary,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...elevation.card,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  rowText: { flex: 1 },
  note: {
    backgroundColor: colors.warningTint,
    padding: spacing.sm,
    borderRadius: radii.sm,
  },
  complete: { textAlign: 'center', padding: spacing.md },
});
