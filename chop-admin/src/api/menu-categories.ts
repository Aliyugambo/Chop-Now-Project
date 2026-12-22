import { apiClient, unwrapResponse } from './client';

export type MenuCategoryListItem = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  isAvailable: boolean;
  itemCount: number;
  createdAt: string;
};

export async function listMenuCategories(restaurantId: string, menuId: string): Promise<MenuCategoryListItem[]> {
  const { data } = await apiClient.get<
    MenuCategoryListItem[] | { success: boolean; message: string; data: MenuCategoryListItem[] }
  >(`/restaurants/${restaurantId}/menus/${menuId}/categories`);
  return unwrapResponse(data);
}

export async function getMenuCategory(restaurantId: string, categoryId: string): Promise<any> {
  const { data } = await apiClient.get<any>(`/restaurants/${restaurantId}/categories/${categoryId}`);
  return unwrapResponse(data);
}

export async function createMenuCategory(restaurantId: string, menuId: string, input: {
  name: string;
  description?: string;
  imageUrl?: string;
  displayOrder?: number;
  isAvailable?: boolean;
}): Promise<any> {
  const { data } = await apiClient.post<any>(`/restaurants/${restaurantId}/menus/${menuId}/categories`, input);
  return unwrapResponse(data);
}

export async function updateMenuCategory(restaurantId: string, categoryId: string, input: Partial<{
  name: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  isAvailable: boolean;
}>): Promise<any> {
  const { data } = await apiClient.patch<any>(`/restaurants/${restaurantId}/categories/${categoryId}`, input);
  return unwrapResponse(data);
}

export async function deleteMenuCategory(restaurantId: string, categoryId: string): Promise<void> {
  await apiClient.delete(`/restaurants/${restaurantId}/categories/${categoryId}`);
}
