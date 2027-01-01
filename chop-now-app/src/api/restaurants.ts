import { apiClient } from './client';
import { unwrapResponse, type ApiEnvelope } from './response';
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

export async function listAllRestaurants() {
  const limit = 100;
  const getPage = async (page: number) => {
    const { data: response } = await apiClient.get<
      Restaurant[] | ApiEnvelope<Restaurant[]>
    >('/restaurants', { params: { page, limit } });
    return {
      restaurants: unwrapResponse(response),
      totalPages: Array.isArray(response) ? 1 : response.meta?.totalPages ?? 1,
    };
  };

  const firstPage = await getPage(1);
  if (firstPage.totalPages <= 1) return firstPage.restaurants;

  const remainingPages = await Promise.all(
    Array.from({ length: firstPage.totalPages - 1 }, (_, index) => getPage(index + 2)),
  );
  return firstPage.restaurants.concat(...remainingPages.map(({ restaurants }) => restaurants));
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
