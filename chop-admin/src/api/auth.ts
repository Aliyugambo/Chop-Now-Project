import { apiClient, unwrapResponse, setToken } from './client';
import type { AuthResponse, User } from '../types';

type LoginInput = { email: string; password: string };

export type RestaurantOwnerRegistration = {
  email: string;
  phone: string;
  password: string;
  firstName: string;
  lastName: string;
};

export async function login(input: LoginInput): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse | { success: boolean; message: string; data: AuthResponse }>(
    '/auth/login',
    input,
  );
  return unwrapResponse(data);
}

export async function getMe(): Promise<User> {
  const { data } = await apiClient.get<User | { success: boolean; message: string; data: User }>('/auth/me');
  return unwrapResponse(data);
}

export async function registerRestaurantOwner(input: RestaurantOwnerRegistration): Promise<void> {
  await apiClient.post('/auth/register-owner', input);
}

export async function logout() {
  setToken(null);
}
