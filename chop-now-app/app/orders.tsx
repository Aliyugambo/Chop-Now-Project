import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowDownUp, Clock3, MapPin, ReceiptText } from 'lucide-react-native';
import { listMyOrders } from '../src/api/orders';
import { getApiErrorMessage } from '../src/api/client';
import { AppText } from '../src/components/AppText';
import { PriceText } from '../src/components/cards';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../src/components/feedback';
import { AppHeader } from '../src/components/layout';
import { ScreenContainer } from '../src/components/ScreenContainer';
import { colors, elevation, radii, spacing } from '../src/constants/theme';
import { useCustomer } from '../src/state/CustomerProvider';
import { useOrderSocket } from '../src/context/OrderSocketContext';
import type { Order } from '../src/types/api';

function orderTone(status: string): 'success' | 'warning' | 'error' | 'information' | 'neutral' {
  if (status === 'DELIVERED') return 'success';
  if (status === 'CANCELLED') return 'error';
  if (status === 'IN_TRANSIT' || status === 'READY_FOR_PICKUP') return 'information';
  if (status === 'PENDING' || status === 'PREPARING') return 'warning';
  return 'neutral';
}

export default function OrdersScreen() {
  const { user } = useCustomer();
  const { onOrderStatusChanged, onOrderAccepted, onOrderRejected, onOrderCancelled, onPaymentConfirmed, joinOrder } = useOrderSocket();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const response = await listMyOrders();
      setOrders(response);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Your orders could not be loaded.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (user) void loadOrders();
    else setLoading(false);
  }, [loadOrders, user]);

  // Real-time: listen for order status changes from vendor/admin
  useEffect(() => {
    const unsubStatus = onOrderStatusChanged((updatedOrder: any) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id || o.orderNumber === updatedOrder.orderNumber
          ? { ...o, status: updatedOrder.status, updatedAt: updatedOrder.updatedAt } : o)),
      );
    });

    const unsubAccepted = onOrderAccepted((updatedOrder: any) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id || o.orderNumber === updatedOrder.orderNumber
          ? { ...o, status: updatedOrder.status } : o)),
      );
    });

    const unsubRejected = onOrderRejected((updatedOrder: any) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id || o.orderNumber === updatedOrder.orderNumber
          ? { ...o, status: updatedOrder.status } : o)),
      );
    });

    const unsubCancelled = onOrderCancelled((updatedOrder: any) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id || o.orderNumber === updatedOrder.orderNumber
          ? { ...o, status: updatedOrder.status } : o)),
      );
    });

    const unsubPaymentConfirmed = onPaymentConfirmed((updatedPayment: any) => {
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id === updatedPayment.orderId || o.orderNumber === updatedPayment.orderNumber) {
            return { ...o, status: updatedPayment.orderStatus };
          }
          return o;
        }),
      );
    });

    return () => {
      unsubStatus();
      unsubAccepted();
      unsubRejected();
      unsubCancelled();
      unsubPaymentConfirmed();
    };
  }, [onOrderStatusChanged, onOrderAccepted, onOrderRejected, onOrderCancelled, onPaymentConfirmed]);

  // Join individual order rooms for existing orders
  useEffect(() => {
    orders.forEach((order) => {
      void joinOrder(order.id);
    });
  }, [orders, joinOrder]);

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadOrders(true)} tintColor={colors.primary} />}
      >
        <AppHeader locationLabel="YOUR ACCOUNT" locationValue="Order history" />
        <View style={styles.heading}>
          <AppText size="h1" weight="bold">Your orders</AppText>
          <AppText color={colors.textSecondary}>See what’s on its way and revisit past favourites.</AppText>
        </View>

        {!user ? (
          <EmptyState
            title="Sign in to see your orders"
            description="Your order history will be waiting here."
            icon={ReceiptText}
            actionLabel="Log in"
            onAction={() => router.push('/(auth)/sign-in')}
          />
        ) : loading ? (
          <LoadingState message="Loading your orders..." />
        ) : error && orders.length === 0 ? (
          <ErrorState message={error} onRetry={() => void loadOrders()} />
        ) : orders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            description="Once you order a meal, its progress will show up here."
            icon={ReceiptText}
            actionLabel="Explore restaurants"
            onAction={() => router.replace('/(tabs)')}
          />
        ) : (
          <>
            {error ? <ErrorState message={error} onRetry={() => void loadOrders()} /> : null}
            <View style={styles.orderList}>
              {orders.map((order) => (
                <Pressable key={order.id} onPress={() => router.push(`/orders/${order.id}`)} style={styles.orderCard}>
                  <View style={styles.orderTop}>
                    <View style={styles.orderTitle}>
                      <AppText size="h3" weight="semibold">{order.restaurant.name}</AppText>
                      <AppText color={colors.textSecondary} size="small">{order.orderNumber}</AppText>
                    </View>
                    <StatusBadge label={order.status.replace(/_/g, ' ')} tone={orderTone(order.status)} />
                  </View>
                  <View style={styles.detailRow}>
                    <Clock3 color={colors.textSecondary} size={16} />
                    <AppText color={colors.textSecondary} size="small">{new Date(order.createdAt).toLocaleString()}</AppText>
                  </View>
                  <View style={styles.detailRow}>
                    <MapPin color={colors.textSecondary} size={16} />
                    <AppText color={colors.textSecondary} numberOfLines={2} size="small" style={styles.address}>
                      {order.address?.addressLine ?? 'Pickup order'}
                    </AppText>
                  </View>
                  <View style={styles.itemList}>
                    {order.items.map((item) => (
                      <View key={item.id} style={styles.detailRow}>
                        <AppText color={colors.textSecondary} size="small" style={styles.address}>
                          {item.quantity} × {item.name}
                        </AppText>
                        <AppText size="small" weight="medium">₦{item.totalPrice.toLocaleString('en-NG')}</AppText>
                      </View>
                    ))}
                  </View>
                  <View style={styles.totalRow}>
                    <View style={styles.detailRow}>
                      <ArrowDownUp color={colors.primary} size={16} />
                      <AppText size="small" weight="semibold">
                        {(order.payments[0]?.method ?? 'CASH').replace(/_/g, ' ')}
                      </AppText>
                    </View>
                    <PriceText amount={order.totals.total} />
                  </View>
                  {order.payments[0]?.method === 'TRANSFER' && order.payments[0].status === 'PENDING' ? (
                    <AppText color={colors.warning} size="small">Transfer payment is awaiting verification.</AppText>
                  ) : null}
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingBottom: spacing.xxxl },
  heading: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm },
  orderList: { paddingHorizontal: spacing.lg, gap: spacing.md },
  orderCard: { padding: spacing.md, gap: spacing.md, borderRadius: radii.lg, backgroundColor: colors.surface, ...elevation.card },
  orderTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  orderTitle: { flex: 1, gap: spacing.xs },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  address: { flex: 1 },
  itemList: { gap: spacing.sm, paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
