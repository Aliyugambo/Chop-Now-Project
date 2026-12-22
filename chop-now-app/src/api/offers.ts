import { apiClient } from './client';
import { unwrapResponse } from './response';
import type { Offer } from '../types/api';

export async function listOffers() {
  const { data } = await apiClient.get<
    Offer[] | { success: boolean; message: string; data: Offer[] }
  >('/coupons/offers');
  return unwrapResponse(data);
}
