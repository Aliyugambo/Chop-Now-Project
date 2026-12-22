import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Clock, DollarSign, Users, Building2, CreditCard } from 'lucide-react-native';
import { getOrderById } from '../../src/api/orders';
import { getApiErrorMessage } from '../../src/api/client';
import { AppText } from '../../src/components/AppText';
import { PriceText } from '../../src/components/cards';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../src/components/feedback';
import { AppHeader } from '../../src/components/layout';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { colors, elevation, radii, spacing } from '../../src/constants/theme';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams();
  const orderId = typeof id === 'string' ? id : id?.[0];
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!orderId) {
        setError('Order ID is required.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await getOrderById(orderId);
        if (active) setOrder(data);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Could not load order details.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [orderId]);

  if (loading) return <LoadingState message="Loading order details..." />;
  if (error) return <ErrorState message={error} onRetry={() => router.back()} />;
  if (!order) return <EmptyState title="Order not found" icon={Users} />;

  const statusTone: Record<string, 'success' | 'warning' | 'error' | 'information' | 'neutral'> = {
    PENDING: 'warning',
    CONFIRMED: 'information',
    PREPARING: 'information',
    OUT_FOR_DELIVERY: 'information',
    DELIVERED: 'success',
    CANCELLED: 'error',
    REJECTED: 'error',
  };

  const itemTotal = order.items.reduce((sum: number, item: any) => sum + (item.totalPrice || item.price || 0) * item.quantity, 0);

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => router.back()} style={styles.backRow}>
          <ArrowLeft color={colors.primary} size={20} />
          <AppText color={colors.primary} weight="semibold">Back to orders</AppText>
        </Pressable>

        <View style={styles.headerRow}>
          <View>
            <AppText size="h3" weight="semibold">Order #{order.orderNumber}</AppText>
            <StatusBadge label={order.status.replace(/_/g, ' ')} tone={statusTone[order.status] || 'neutral'} />
          </View>
        </View>

        <View style={styles.section}>
            <AppText size="h3" weight="semibold" style={styles.sectionTitle}>
              Order Summary
            </AppText>
          <View style={styles.summaryRow}>
            <View style={styles.statItem}>
              <AppText color={colors.textSecondary} size="small">Restaurant</AppText>
              <AppText weight="medium">{order.restaurant?.name || '—'}</AppText>
            </View>
            <View style={styles.statItem}>
              <AppText color={colors.textSecondary} size="small">Customer</AppText>
              <AppText weight="medium">
                {order.user?.firstName} {order.user?.lastName}
              </AppText>
            </View>
            <View style={styles.statItem}>
              <AppText color={colors.textSecondary} size="small">Date</AppText>
              <AppText weight="medium">
                {new Date(order.createdAt).toLocaleDateString()}
              </AppText>
            </View>
            <View style={styles.statItem}>
              <AppText color={colors.textSecondary} size="small">Time</AppText>
              <AppText weight="medium">
                {new Date(order.createdAt).toLocaleTimeString()}
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.section}>
            <AppText size="h3" weight="semibold" style={styles.sectionTitle}>
              Items
            </AppText>
          <View style={styles.itemList}>
            {order.items.map((item: any, idx: number) => (
              <View key={item.id || idx} style={styles.itemRow}>
                <View style={styles.itemInfo}>
                  <AppText weight="medium">{item.name}</AppText>
                  <AppText color={colors.textSecondary} size="small">
                    {item.quantity} ×
                  </AppText>
                </View>
                <View style={styles.itemPrice}>
                  <AppText weight="medium">₦{item.totalPrice.toLocaleString('en-NG')}</AppText>
                </View>
              </View>
            ))}
            <View style={styles.totalDivider} />
            <View style={styles.totalRow}>
              <AppText weight="semibold">Order Total</AppText>
              <PriceText amount={itemTotal} />
            </View>
          </View>
        </View>

        <View style={styles.section}>
            <AppText size="h3" weight="semibold" style={styles.sectionTitle}>
              Payment
            </AppText>
          <View style={styles.summaryRow}>
            <View style={styles.statItem}>
              <AppText color={colors.textSecondary} size="small">Method</AppText>
              <AppText weight="medium">
                {order.payments?.[0]?.method || '—'}
              </AppText>
            </View>
            <View style={styles.statItem}>
              <AppText color={colors.textSecondary} size="small">Status</AppText>
              <AppText weight="medium">
                {order.payments?.[0]?.status || '—'}
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.section}>
            <AppText size="h3" weight="semibold" style={styles.sectionTitle}>
              Delivery Address
            </AppText>
          <View style={styles.summaryRow}>
            <AppText color={colors.textSecondary} size="small">
              {order.address?.addressLine || 'Pickup order'}
            </AppText>
          </View>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
  section: { marginBottom: spacing.lg },
  sectionTitle: { marginBottom: spacing.sm, color: colors.textPrimary },
  statItem: { flex: 1 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  itemList: { gap: spacing.sm },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  itemInfo: { flex: 1 },
  itemPrice: { flexShrink: 0 },
  totalDivider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
  },
  bottomSpacer: { height: 60 },
});
