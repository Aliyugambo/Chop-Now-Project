import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { io, type Socket } from 'socket.io-client';
import { getApiErrorMessage } from '../../../src/api/client';
import { getDeliveries, type Delivery } from '../../../src/api/rider';
import { AppText } from '../../../src/components/AppText';
import { RiderDashboardMap } from '../../../src/components/RiderDashboardMap';
import { ScreenContainer } from '../../../src/components/ScreenContainer';
import { colors, spacing } from '../../../src/constants/theme';
import * as storage from '../../../src/storage/storage';

export default function RiderDeliveriesScreen() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getDeliveries();
      const data = Array.isArray(result) ? result : (result as Delivery[]);
      setDeliveries(data);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Could not load deliveries.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      try {
        const result = await getDeliveries();
        if (active) setDeliveries(Array.isArray(result) ? result : (result as Delivery[]));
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
      socketRef.current = socket;
      socket.on('delivery:assigned', () => {
        if (active) void load();
      });
      socket.on('delivery:status_changed', () => {
        if (active) void load();
      });
    }
    void connect();
    return () => {
      active = false;
      socket?.disconnect();
    };
  }, [load]);

  const availableCount = deliveries.filter((d) => d.status === 'UNASSIGNED').length;
  const myCount = deliveries.filter((d) => d.status !== 'UNASSIGNED').length;

  if (loading) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <AppText size="h1" weight="bold">Rider Map</AppText>
        <AppText size="caption" color={colors.textSecondary}>
          {availableCount} available · {myCount} assigned
        </AppText>
      </View>
      {error ? <AppText color={colors.error} style={styles.error}>{error}</AppText> : null}
      <RiderDashboardMap onDeliveryPress={(deliveryId) => {
        router.push(`/rider/delivery/${deliveryId}` as Href);
      }} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  error: { marginHorizontal: spacing.lg, marginBottom: spacing.sm },
});
