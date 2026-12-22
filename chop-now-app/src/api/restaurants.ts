import { apiClient } from './client';
import { unwrapResponse } from './response';
import type { MenuItem, Restaurant } from '../types/api';

export async function listRestaurants(params: {
  search?: string;
  city?: string;
  state?: string;
  cuisine?: string[];
  rating?: number;
  page?: number;
  limit?: number;
} = {}) {
  const { data } = await apiClient.get<Restaurant[] | { success: boolean; message: string; data: Restaurant[] }>(
    '/restaurants',
    { params },
  );
  return unwrapResponse(data);
}

export async function getRestaurant(id: string) {
  const { data } = await apiClient.get<Restaurant | { success: boolean; message: string; data: Restaurant }>(`/restaurants/${id}`);
  return unwrapResponse(data);
}

export async function getRestaurantMenus(id: string) {
  const { data } = await apiClient.get<MenuItem[] | { success: boolean; message: string; data: MenuItem[] }>(
    `/restaurants/${id}/menus`,
  );
  return unwrapResponse(data);
}
