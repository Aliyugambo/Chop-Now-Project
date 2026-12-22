import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router, type Href } from 'expo-router';
import { io, type Socket } from 'socket.io-client';
import { MapPin, PackageCheck, Store } from 'lucide-react-native';
import { getApiErrorMessage } from '../../../src/api/client';
import { getDeliveries, type Delivery } from '../../../src/api/rider';
import { AppText } from '../../../src/components/AppText';
import { ScreenContainer } from '../../../src/components/ScreenContainer';
import { colors, elevation, radii, spacing } from '../../../src/constants/theme';
import * as storage from '../../../src/storage/storage';

export default function RiderDeliveriesScreen() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      setDeliveries(await getDeliveries());
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Could not load deliveries.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      try {
        const result = await getDeliveries();
        if (active) setDeliveries(result);
      } catch (loadError) {
        if (active) setError(getApiErrorMessage(loadError, 'Could not load deliveries.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    void hydrate();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    let socket: Socket | null = null;
    async function connect() {
      const token = await storage.getItemAsync('chop-now-access-token');
      const apiUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, '');
      if (!token || !apiUrl) return;
      socket = io(`${apiUrl}/orders`, {
        auth: { token },
        transports: ['websocket', 'polling'],
      });
      socket.on('delivery:assigned', () => {
        if (active) void load(true);
      });
    }
    void connect();
    return () => {
      active = false;
      socket?.disconnect();
    };
  }, [load]);

  if (loading) {
    return (
      <ScreenContainer>
        <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <AppText size="h1" weight="bold">My deliveries</AppText>
        <AppText color={colors.textSecondary}>Assigned orders and delivery progress</AppText>
      </View>
      {error ? <AppText color={colors.error} style={styles.error}>{error}</AppText> : null}
      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
      >
        {deliveries.length === 0 ? (
          <View style={styles.empty}>
            <PackageCheck color={colors.textSecondary} size={42} />
            <AppText size="h3" weight="semibold">No deliveries yet</AppText>
            <AppText color={colors.textSecondary} style={styles.emptyText}>
              Pull down to refresh after a vendor accepts an order.
            </AppText>
          </View>
        ) : deliveries.map((delivery) => (
          <Pressable
            key={delivery.id}
            onPress={() => router.push(`/rider/delivery/${delivery.id}` as Href)}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <View style={styles.cardHeader}>
              <AppText size="h3" weight="semibold">#{delivery.order.orderNumber}</AppText>
              <AppText color={colors.primary} size="caption" weight="bold">
                {delivery.status.replace(/_/g, ' ')}
              </AppText>
            </View>
            <View style={styles.row}>
              <Store color={colors.primary} size={18} />
              <AppText style={styles.rowText}>{delivery.order.restaurant.name}</AppText>
            </View>
            <View style={styles.row}>
              <MapPin color={colors.primary} size={18} />
              <AppText style={styles.rowText}>
                {delivery.order.addressSnapshot
                  ? `${delivery.order.addressSnapshot.addressLine}, ${delivery.order.addressSnapshot.city}`
                  : 'Address unavailable'}
              </AppText>
            </View>
            <AppText color={colors.primary} weight="semibold">View and update delivery</AppText>
          </Pressable>
        ))}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.md, gap: spacing.xs },
  error: { marginHorizontal: spacing.lg, marginBottom: spacing.sm },
  list: { padding: spacing.lg, gap: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...elevation.card,
  },
  pressed: { opacity: 0.9 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rowText: { flex: 1 },
  empty: { alignItems: 'center', paddingVertical: spacing.xxl, gap: spacing.sm },
  emptyText: { textAlign: 'center' },
});
