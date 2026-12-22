import { apiClient } from './client';
import { unwrapResponse } from './response';
import type { DeliveryAddress } from '../types/api';

export async function listMyAddresses() {
  const { data } = await apiClient.get<
    DeliveryAddress[] | { success: boolean; message: string; data: DeliveryAddress[] }
  >('/users/me/addresses');
  return unwrapResponse(data);
}
