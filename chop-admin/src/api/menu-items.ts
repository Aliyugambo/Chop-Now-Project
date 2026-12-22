import { apiClient, unwrapResponse } from './client';

export type MenuItemListItem = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  status: string;
  isPopular: boolean;
  isAvailable: boolean;
  displayOrder: number;
  createdAt: string;
};

export async function listMenuItems(restaurantId: string, categoryId: string, page?: number, limit?: number): Promise<{ data: MenuItemListItem[]; meta: any }> {
  const params: Record<string, string> = {};
  if (page !== undefined) params.page = String(page);
  if (limit !== undefined) params.limit = String(limit);
  const { data } = await apiClient.get<
    { data: MenuItemListItem[]; meta: any } | { success: boolean; message: string; data: { data: MenuItemListItem[]; meta: any } }
  >(`/restaurants/${restaurantId}/categories/${categoryId}/items`, { params });
  return unwrapResponse(data);
}

export async function getMenuItem(restaurantId: string, itemId: string): Promise<any> {
  const { data } = await apiClient.get<any>(`/restaurants/${restaurantId}/items/${itemId}`);
  return unwrapResponse(data);
}

export async function createMenuItem(restaurantId: string, categoryId: string, input: {
  name: string;
  description?: string;
  price: number;
  image?: File | null;
  status?: string;
  isPopular?: boolean;
  displayOrder?: number;
  isAvailable?: boolean;
}): Promise<any> {
  const formData = new FormData();
  formData.append('name', input.name);
  if (input.description) formData.append('description', input.description);
  formData.append('price', String(input.price));
  if (input.image) formData.append('image', input.image);
  formData.append('status', input.status ?? 'AVAILABLE');
  formData.append('isPopular', String(input.isPopular ?? false));
  formData.append('isAvailable', String(input.isAvailable ?? true));
  if (input.displayOrder !== undefined) formData.append('displayOrder', String(input.displayOrder));

  const { data } = await apiClient.post<any>(`/restaurants/${restaurantId}/categories/${categoryId}/items`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return unwrapResponse(data);
}

export async function updateMenuItem(restaurantId: string, itemId: string, input: Partial<{
  name: string;
  description: string;
  price: number;
  image: File | null;
  status: string;
  isPopular: boolean;
  displayOrder: number;
  isAvailable: boolean;
}>): Promise<any> {
  const formData = new FormData();
  if (input.name !== undefined) formData.append('name', input.name);
  if (input.description !== undefined) formData.append('description', input.description);
  if (input.price !== undefined) formData.append('price', String(input.price));
  if (input.image) formData.append('image', input.image);
  if (input.status !== undefined) formData.append('status', input.status);
  if (input.isPopular !== undefined) formData.append('isPopular', String(input.isPopular));
  if (input.isAvailable !== undefined) formData.append('isAvailable', String(input.isAvailable));
  if (input.displayOrder !== undefined) formData.append('displayOrder', String(input.displayOrder));

  const { data } = await apiClient.patch<any>(`/restaurants/${restaurantId}/items/${itemId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return unwrapResponse(data);
}

export async function deleteMenuItem(restaurantId: string, itemId: string): Promise<void> {
  await apiClient.delete(`/restaurants/${restaurantId}/items/${itemId}`);
}
