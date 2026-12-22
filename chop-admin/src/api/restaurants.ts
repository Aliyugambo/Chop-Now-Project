import { apiClient, unwrapResponse } from './client';
import type { Restaurant } from '../types';

export async function listManagedRestaurants(): Promise<Restaurant[]> {
  const { data } = await apiClient.get<
    Restaurant[] | { success: boolean; message: string; data: Restaurant[] }
  >('/restaurants/manage/mine');
  return unwrapResponse(data);
}

export async function getRestaurant(id: string): Promise<Restaurant> {
  const { data } = await apiClient.get<
    Restaurant | { success: boolean; message: string; data: Restaurant }
  >(`/restaurants/${id}`);
  return unwrapResponse(data);
}

export async function createRestaurant(input: {
  name: string;
  slug: string;
  description?: string;
  addressLine: string;
  city: string;
  state: string;
  phone?: string;
  email?: string;
  deliveryFee?: number;
  minimumOrder?: number;
  preparationTime?: number;
  isDeliveryAvailable?: boolean;
  isPickupAvailable?: boolean;
  logo?: File | null;
  coverImage?: File | null;
}): Promise<Restaurant> {
  const formData = new FormData();
  formData.append('name', input.name);
  formData.append('slug', input.slug);
  if (input.description) formData.append('description', input.description);
  formData.append('addressLine', input.addressLine);
  formData.append('city', input.city);
  formData.append('state', input.state);
  if (input.phone) formData.append('phone', input.phone);
  if (input.email) formData.append('email', input.email);
  if (input.deliveryFee !== undefined) formData.append('deliveryFee', String(input.deliveryFee));
  if (input.minimumOrder !== undefined) formData.append('minimumOrder', String(input.minimumOrder));
  if (input.preparationTime !== undefined) formData.append('preparationTime', String(input.preparationTime));
  if (input.isDeliveryAvailable !== undefined) formData.append('isDeliveryAvailable', String(input.isDeliveryAvailable));
  if (input.isPickupAvailable !== undefined) formData.append('isPickupAvailable', String(input.isPickupAvailable));
  if (input.logo) formData.append('logo', input.logo);
  if (input.coverImage) formData.append('coverImage', input.coverImage);

  const { data } = await apiClient.post<
    Restaurant | { success: boolean; message: string; data: Restaurant }
  >('/restaurants', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return unwrapResponse(data);
}

export async function updateRestaurant(id: string, input: Partial<{
  name: string;
  slug: string;
  description: string;
  addressLine: string;
  city: string;
  state: string;
  logo: string;
  coverImage: string;
  phone: string;
  email: string;
  deliveryFee: number;
  minimumOrder: number;
  preparationTime: number;
  isDeliveryAvailable: boolean;
  isPickupAvailable: boolean;
  allowsScheduling: boolean;
  isOpen: boolean;
}>): Promise<Restaurant> {
  const { data } = await apiClient.patch<
    Restaurant | { success: boolean; message: string; data: Restaurant }
  >(`/restaurants/${id}`, input);
  return unwrapResponse(data);
}

export async function updateRestaurantStatus(id: string, input: { status: string; reason?: string }): Promise<Restaurant> {
  const { data } = await apiClient.patch<
    Restaurant | { success: boolean; message: string; data: Restaurant }
  >(`/restaurants/${id}/status`, input);
  return unwrapResponse(data);
}

export async function deleteRestaurant(id: string): Promise<void> {
  await apiClient.delete(`/restaurants/${id}`);
}

export type RestaurantStaff = {
  id: string;
  userId: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  };
};

export async function assignStaff(restaurantId: string, body: { userId: string; role?: string }): Promise<RestaurantStaff> {
  const { data } = await apiClient.post<
    RestaurantStaff | { success: boolean; message: string; data: RestaurantStaff }
  >(`/restaurants/${restaurantId}/staff`, body);
  return unwrapResponse(data);
}

export async function listStaff(restaurantId: string): Promise<RestaurantStaff[]> {
  const { data } = await apiClient.get<
    RestaurantStaff[] | { success: boolean; message: string; data: RestaurantStaff[] }
  >(`/restaurants/${restaurantId}/staff`);
  return unwrapResponse(data);
}

export async function removeStaff(staffId: string): Promise<void> {
  await apiClient.delete(`/restaurants/staff/${staffId}`);
}
