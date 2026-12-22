import { apiClient } from './client';
import { unwrapResponse } from './response';
import type { AuthResponse, User } from '../types/api';

type LoginResult = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

async function login(email: string, password: string): Promise<AuthResponse> {
  const { data } = await apiClient.post<LoginResult | { success: boolean; message: string; data: LoginResult }>(
    '/auth/login',
    { email, password },
  );
  return unwrapResponse(data);
}

export async function signIn(email: string, password: string) {
  return login(email, password);
}

export async function signUp(input: {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  phone?: string;
}) {
  await apiClient.post('/auth/register', input);
  return login(input.email, input.password);
}

export async function signUpRider(input: {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  phone: string;
  vehicleType: string;
  vehiclePlate: string;
  documents: Record<string, string>;
}) {
  await apiClient.post('/auth/register-rider', input);
  return login(input.email, input.password);
}

export async function getProfile() {
  const { data } = await apiClient.get<User | { success: boolean; message: string; data: User }>('/auth/me');
  return unwrapResponse(data);
}
