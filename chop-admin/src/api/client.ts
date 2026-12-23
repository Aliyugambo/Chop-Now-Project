/// <reference types="vite/client" />
import { create, isAxiosError } from 'axios';

const apiBaseUrl = (
  import.meta.env.VITE_API_URL
  || import.meta.env.VITE_PROD_API_URL
  || 'http://localhost:3000/api/v1'
).trim().replace(/\/+$/, '');

export const apiClient = create({
  baseURL: apiBaseUrl,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const TOKEN_KEY = 'chop-admin-access-token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (isAxiosError(error) && error.response?.status === 401) {
      setToken(null);
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.replace('/login');
      }
    }
    return Promise.reject(error);
  },
);

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    if (!error.response) {
      return `Unable to reach the API (${error.code ?? error.message}). Check that the backend is running.`;
    }
    const responseData = error.response.data;
    if (responseData && typeof responseData === 'object' && 'message' in responseData) {
      const { message } = responseData;
      if (typeof message === 'string') return message;
      if (Array.isArray(message) && message.every((entry) => typeof entry === 'string')) {
        return message.join(', ');
      }
    }
    return `${error.message} (HTTP ${error.response.status})`;
  }
  return error instanceof Error ? error.message : fallback;
}

export function unwrapResponse<T>(data: unknown): T {
  if (data && typeof data === 'object' && 'data' in data) {
    return (data as { data: T }).data;
  }
  return data as T;
}

export { TOKEN_KEY };
