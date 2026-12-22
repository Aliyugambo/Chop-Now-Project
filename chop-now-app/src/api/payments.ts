import { apiClient } from './client';
import { unwrapResponse } from './response';

export type PaymentInitialization = {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
};

export type PaymentVerification = {
  status: string;
  reference: string;
};

export async function initializePayment(orderId: string, callbackUrl: string) {
  const { data } = await apiClient.post<
    PaymentInitialization | { success: boolean; message: string; data: PaymentInitialization }
  >('/payments/initialize', { orderId, callbackUrl });
  return unwrapResponse(data);
}

export async function verifyPayment(reference: string) {
  const { data } = await apiClient.get<
    PaymentVerification | { success: boolean; message: string; data: PaymentVerification }
  >(`/payments/${encodeURIComponent(reference)}/verify`);
  return unwrapResponse(data);
}
