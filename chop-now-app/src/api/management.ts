import { apiClient } from './client';
import { unwrapResponse } from './response';
import type { MenuItem, Restaurant } from '../types/api';

export type ManagedMenu = {
  id: string;
  restaurantId: string;
  name: string;
  description?: string | null;
};

export type ManagedCategory = {
  id: string;
  menuId: string;
  name: string;
};

export type CreateRestaurantInput = {
  name: string;
  slug: string;
  addressLine: string;
  city: string;
  state: string;
  coverImage: string;
};

export async function listManagedRestaurants() {
  const { data } = await apiClient.get<
    Restaurant[] | { success: boolean; message: string; data: Restaurant[] }
  >('/restaurants/manage/mine');
  return unwrapResponse(data);
}

export async function createRestaurant(input: CreateRestaurantInput) {
  const { data } = await apiClient.post<
    Restaurant | { success: boolean; message: string; data: Restaurant }
  >('/restaurants', input);
  return unwrapResponse(data);
}

export async function listManagedMenus(restaurantId: string) {
  const { data } = await apiClient.get<
    ManagedMenu[] | { success: boolean; message: string; data: ManagedMenu[] }
  >(`/restaurants/${restaurantId}/menus/manage`, { params: { page: 1, limit: 100 } });
  return unwrapResponse(data);
}

export async function createMenu(restaurantId: string, name: string) {
  const { data } = await apiClient.post<
    ManagedMenu | { success: boolean; message: string; data: ManagedMenu }
  >(`/restaurants/${restaurantId}/menus`, { name });
  return unwrapResponse(data);
}

export async function listMenuCategories(restaurantId: string, menuId: string) {
  const { data } = await apiClient.get<
    ManagedCategory[] | { success: boolean; message: string; data: ManagedCategory[] }
  >(`/restaurants/${restaurantId}/menus/${menuId}/categories`);
  return unwrapResponse(data);
}

export async function createMenuCategory(restaurantId: string, menuId: string, name: string) {
  const { data } = await apiClient.post<
    ManagedCategory | { success: boolean; message: string; data: ManagedCategory }
  >(`/restaurants/${restaurantId}/menus/${menuId}/categories`, { name });
  return unwrapResponse(data);
}

export async function createMenuItem(
  restaurantId: string,
  categoryId: string,
  input: Pick<MenuItem, 'name' | 'price' | 'imageUrl'> & { description?: string },
) {
  const { data } = await apiClient.post<
    MenuItem | { success: boolean; message: string; data: MenuItem }
  >(`/restaurants/${restaurantId}/categories/${categoryId}/items`, input);
  return unwrapResponse(data);
}
