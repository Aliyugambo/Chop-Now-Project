import { apiClient, unwrapResponse } from './client';
import type { User, Order, AdminDashboardStats } from '../types';

export async function createUser(input: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role?: string;
}): Promise<User> {
  const { data } = await apiClient.post<
    User | { success: boolean; message: string; data: User }
  >('/admin/users', input);
  return unwrapResponse(data);
}

export async function getAdminDashboard(): Promise<AdminDashboardStats> {
  const { data } = await apiClient.get<{ success: boolean; message: string; data: AdminDashboardStats }>('/admin/dashboard');
  return unwrapResponse(data);
}

export async function getUsers(): Promise<User[]> {
  const { data } = await apiClient.get<
    User[] | { success: boolean; message: string; data: User[] }
  >('/admin/users');
  return unwrapResponse(data);
}

export async function deleteAdminUser(userId: string): Promise<void> {
  await apiClient.delete(`/admin/users/${userId}`);
}

export type PendingRider = {
  id: string;
  vehicleType: string | null;
  vehiclePlate: string | null;
  documents: Record<string, string> | null;
  createdAt: string;
  user: {
    id: string;
    email: string;
    phone: string | null;
    firstName: string;
    lastName: string;
  };
};

export async function getPendingRiders(): Promise<PendingRider[]> {
  const { data } = await apiClient.get<
    PendingRider[] | { success: boolean; message: string; data: PendingRider[] }
  >('/admin/riders/pending');
  return unwrapResponse(data);
}

export async function verifyRider(riderId: string): Promise<PendingRider> {
  const { data } = await apiClient.post<
    PendingRider | { success: boolean; message: string; data: PendingRider }
  >(`/admin/riders/${riderId}/verify`);
  return unwrapResponse(data);
}

type Query = Record<string, string | number | boolean | undefined>;

export async function getAllOrders(query?: Query): Promise<Order[]> {
  const { data } = await apiClient.get<
    { success: boolean; message: string; data: Order[] } | Order[]
  >('/admin/orders', { params: query });
  return unwrapResponse(data);
}

export async function getPendingApprovals(query?: Query): Promise<PendingRestaurant[]> {
  const { data } = await apiClient.get<
    { success: boolean; message: string; data: PendingRestaurant[] } | PendingRestaurant[]
  >('/admin/restaurants/pending', { params: query });
  return unwrapResponse(data);
}

type PendingRestaurant = {
  id: string;
  name: string;
  ownerName: string;
  createdAt: string;
};

export async function getRestaurantFinancials(restaurantId: string, query?: Query): Promise<{
  totalOrders: number;
  totalRevenue: number;
  completedOrders: number;
  pendingOrders: number;
  cancelledOrders: number;
  averageOrderValue: number;
  ordersByStatus: Array<{ status: string; count: number; revenue: number }>;
  monthlyRevenue: Array<{ month: string; revenue: number; orders: number }>;
}> {
  const { data } = await apiClient.get<{
    success: boolean;
    message: string;
    data: {
      totalOrders: number;
      totalRevenue: number;
      completedOrders: number;
      pendingOrders: number;
      cancelledOrders: number;
      averageOrderValue: number;
      ordersByStatus: Array<{ status: string; count: number; revenue: number }>;
      monthlyRevenue: Array<{ month: string; revenue: number; orders: number }>;
    };
  }>(`/admin/restaurants/${restaurantId}/financials`, { params: query });
  return unwrapResponse(data);
}

export async function getAdminOrder(orderId: string): Promise<Order> {
  const { data } = await apiClient.get<{ success: boolean; message: string; data: Order }>(
    `/admin/orders/${orderId}`,
  );
  return unwrapResponse(data);
}
