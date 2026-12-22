import { create, isAxiosError } from 'axios';
import * as storage from '../storage/storage';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

function getApiConfigurationError() {
  if (!apiBaseUrl) {
    return 'EXPO_PUBLIC_API_URL is not set. Add the API base URL to your .env file.';
  }

  const prefixCount = apiBaseUrl.match(/\/api\/v1(?=\/|$)/g)?.length ?? 0;
  if (prefixCount !== 1) {
    return 'EXPO_PUBLIC_API_URL must include /api/v1 exactly once.';
  }

  return null;
}

export const apiClient = create({
  baseURL: apiBaseUrl,
  timeout: 15000,
});

apiClient.interceptors.request.use(async (config) => {
  const configurationError = getApiConfigurationError();
  if (configurationError) {
    return Promise.reject(new Error(configurationError));
  }

  const accessToken = await storage.getItemAsync('chop-now-access-token');
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (isAxiosError(error)) {
    if (!error.response) {
      const requestUrl = error.config ? apiClient.getUri(error.config).split('?')[0] : apiBaseUrl;
      return `Unable to reach ${requestUrl || 'the API'} (${error.code ?? error.message}). Check that the backend is running and the URL is reachable from this device.`;
    }

    const responseData: unknown = error.response.data;
    if (responseData && typeof responseData === 'object' && 'message' in responseData) {
      const { message } = responseData;
      if (typeof message === 'string') {
        return message;
      }
      if (Array.isArray(message) && message.every((entry) => typeof entry === 'string')) {
        return message.join(', ');
      }
    }

    return `${error.message} (HTTP ${error.response.status})`;
  }

  return error instanceof Error ? error.message : fallback;
}
