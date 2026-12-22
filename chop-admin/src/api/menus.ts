import { apiClient, unwrapResponse } from './client';

export type MenuListItem = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  status: string;
  isDeliveryOnly: boolean;
  createdAt: string;
  categoryCount: number;
  itemCount: number;
};

export async function listMenus(restaurantId: string, page?: number, limit?: number): Promise<{ data: MenuListItem[]; meta: any }> {
  const params: Record<string, string> = {};
  if (page !== undefined) params.page = String(page);
  if (limit !== undefined) params.limit = String(limit);
  const { data } = await apiClient.get<
    { data: MenuListItem[]; meta: any } | { success: boolean; message: string; data: { data: MenuListItem[]; meta: any } }
  >(`/restaurants/${restaurantId}/menus/manage`, { params });
  return unwrapResponse(data);
}

export async function getMenu(restaurantId: string, menuId: string): Promise<any> {
  const { data } = await apiClient.get<any>(`/restaurants/${restaurantId}/menus/${menuId}`);
  return unwrapResponse(data);
}

export async function createMenu(restaurantId: string, input: {
  name: string;
  description?: string;
  imageUrl?: string;
  displayOrder?: number;
  status?: string;
  isDeliveryOnly?: boolean;
}): Promise<any> {
  const { data } = await apiClient.post<any>(`/restaurants/${restaurantId}/menus`, input);
  return unwrapResponse(data);
}

export async function updateMenu(restaurantId: string, menuId: string, input: Partial<{
  name: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  status: string;
  isDeliveryOnly: boolean;
}>): Promise<any> {
  const { data } = await apiClient.patch<any>(`/restaurants/${restaurantId}/menus/${menuId}`, input);
  return unwrapResponse(data);
}

export async function deleteMenu(restaurantId: string, menuId: string): Promise<void> {
  await apiClient.delete(`/restaurants/${restaurantId}/menus/${menuId}`);
}
