import { apiClient } from './client';
import { unwrapResponse } from './response';
import type { Order } from '../types/api';

export type CreateOrderInput = {
  orderType: 'DELIVERY' | 'PICKUP';
  address?: {
    addressId?: string;
    recipientName?: string;
    recipientPhone?: string;
    addressLine?: string;
    city?: string;
    state?: string;
    latitude?: number;
    longitude?: number;
  };
  items?: Array<{
    menuItemId: string;
    quantity: number;
    selectedModifiers?: Array<{ modifierGroupId: string; modifierIds: string[] }>;
  }>;
  paymentMethod?: 'CASH' | 'CARD' | 'WALLET' | 'TRANSFER';
  customerNote?: string;
  couponCode?: string;
  scheduledTime?: string;
};

export async function listMyOrders(page = 1, limit = 20) {
  const { data } = await apiClient.get<Order[] | { success: boolean; message: string; data: Order[] }>(
    '/orders',
    { params: { page, limit } },
  );
  return unwrapResponse(data);
}

export async function createOrder(input: CreateOrderInput) {
  const { data } = await apiClient.post<Order | { success: boolean; message: string; data: Order }>('/orders', input);
  return unwrapResponse(data);
}

export async function getOrderById(orderId: string) {
  const { data } = await apiClient.get<Order | { success: boolean; message: string; data: Order }>(
    `/orders/${orderId}`,
  );
  return unwrapResponse(data);
}
