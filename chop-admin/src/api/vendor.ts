import { apiClient, unwrapResponse } from './client';
import type { VendorSummary, Order, VendorStatus } from '../types';

type Query = Record<string, string | number | boolean | undefined>;

type TopItem = { name: string; quantity: number };

export async function vendorSummary(restaurantId: string, query?: Query): Promise<VendorSummary> {
  const { data } = await apiClient.get<{ success: boolean; message: string; data: VendorSummary }>(
    '/vendor/dashboard/summary',
    { params: { restaurantId, ...query } },
  );
  return unwrapResponse(data);
}

export async function vendorOrders(restaurantId: string, query?: Query): Promise<Order[]> {
  const { data } = await apiClient.get<{ success: boolean; message: string; data: Order[] }>(
    '/vendor/dashboard/orders',
    { params: { restaurantId, ...query } },
  );
  return unwrapResponse(data);
}

export async function vendorOrderDetail(restaurantId: string, orderId: string): Promise<Order> {
  const { data } = await apiClient.get<{ success: boolean; message: string; data: Order }>(
    `/vendor/dashboard/restaurants/${restaurantId}/orders/${orderId}`,
  );
  return unwrapResponse(data);
}

export async function vendorUpdateOrderStatus(restaurantId: string, orderId: string, status: VendorStatus): Promise<Order> {
  const { data } = await apiClient.patch<{ success: boolean; message: string; data: Order }>(
    `/vendor/dashboard/restaurants/${restaurantId}/orders/${orderId}/status`,
    { status },
  );
  return unwrapResponse(data);
}

export async function vendorRevenue(restaurantId: string, query?: Query): Promise<{ revenue: number }> {
  const { data } = await apiClient.get<{ success: boolean; message: string; data: { revenue: number } }>(
    '/vendor/dashboard/revenue',
    { params: { restaurantId, ...query } },
  );
  return unwrapResponse(data);
}

export type VendorFinancials = {
  totalOrders: number;
  totalRevenue: number;
  completedOrders: number;
  pendingOrders: number;
  cancelledOrders: number;
  averageOrderValue: number;
  ordersByStatus: { status: string; count: number; revenue: number }[];
  monthlyRevenue: { month: string; revenue: number; orders: number }[];
};

export async function vendorFinancials(restaurantId: string, query?: Query): Promise<VendorFinancials> {
  const { data } = await apiClient.get<
    VendorFinancials | { success: boolean; message: string; data: VendorFinancials }
  >('/vendor/dashboard/financials', { params: { restaurantId, ...query } });
  return unwrapResponse(data);
}

export async function vendorTopItems(restaurantId: string, query?: Query): Promise<TopItem[]> {
  const { data } = await apiClient.get<{ success: boolean; message: string; data: TopItem[] }>(
    '/vendor/dashboard/top-items',
    { params: { restaurantId, ...query } },
  );
  return unwrapResponse(data);
}

export async function vendorCustomers(restaurantId: string): Promise<{ customerCount: number }> {
  const { data } = await apiClient.get<{ success: boolean; message: string; data: { customerCount: number } }>(
    '/vendor/dashboard/customers',
    { params: { restaurantId } },
  );
  return unwrapResponse(data);
}
