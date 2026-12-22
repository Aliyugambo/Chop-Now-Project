import { apiClient } from './client';
import { unwrapResponse } from './response';

export type RiderProfile = {
  id: string;
  userId: string;
  vehicleType: string | null;
  vehiclePlate: string | null;
  status: 'OFFLINE' | 'ONLINE' | 'SUSPENDED';
  isVerified: boolean;
};

export type Delivery = {
  id: string;
  status:
    | 'UNASSIGNED'
    | 'ASSIGNED'
    | 'ACCEPTED'
    | 'ARRIVED_AT_RESTAURANT'
    | 'PICKED_UP'
    | 'OUT_FOR_DELIVERY'
    | 'DELIVERED';
  order: {
    id: string;
    orderNumber: string;
    status: string;
    vendorStatus: string;
    customerNote: string | null;
    addressSnapshot: {
      recipientName: string;
      recipientPhone: string;
      addressLine: string;
      city: string;
      state: string;
      latitude: number | null;
      longitude: number | null;
    } | null;
    restaurant: {
      name: string;
      phone: string | null;
      addressLine: string;
      city: string;
      state: string;
      latitude: number | null;
      longitude: number | null;
    };
    user: {
      firstName: string;
      lastName: string;
      phone: string | null;
    };
    items: { name: string; quantity: number }[];
  };
};

export async function getRiderProfile() {
  const { data } = await apiClient.get<RiderProfile | { success: boolean; message: string; data: RiderProfile }>('/riders/me');
  return unwrapResponse(data);
}

export async function createRiderProfile(input: { vehicleType: string; vehiclePlate: string }) {
  const { data } = await apiClient.post<RiderProfile | { success: boolean; message: string; data: RiderProfile }>(
    '/riders',
    input,
  );
  return unwrapResponse(data);
}

export async function setRiderOnline() {
  const { data } = await apiClient.post<RiderProfile | { success: boolean; message: string; data: RiderProfile }>('/riders/me/online');
  return unwrapResponse(data);
}

export async function setRiderOffline() {
  const { data } = await apiClient.post<RiderProfile | { success: boolean; message: string; data: RiderProfile }>('/riders/me/offline');
  return unwrapResponse(data);
}

export async function getDeliveries() {
  const { data } = await apiClient.get<Delivery[] | { success: boolean; message: string; data: Delivery[] }>('/riders/me/deliveries');
  return unwrapResponse(data);
}

async function transition(deliveryId: string, action: string) {
  const { data } = await apiClient.post<{ success: boolean; message: string; data: Delivery }>(
    `/deliveries/${deliveryId}/${action}`,
  );
  return unwrapResponse(data);
}

export const acceptDelivery = (id: string) => transition(id, 'accept');
export const arriveAtRestaurant = (id: string) => transition(id, 'arrived');
export const pickupDelivery = (id: string) => transition(id, 'pickup');
export const startDelivery = (id: string) => transition(id, 'out-for-delivery');
export const completeDelivery = (id: string) => transition(id, 'delivered');
