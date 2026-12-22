export type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
  meta?: { page: number; limit: number; total: number; totalPages: number };
};

export function unwrapResponse<T>(value: T | ApiEnvelope<T>): T {
  if (
    typeof value === 'object'
    && value !== null
    && 'success' in value
    && 'data' in value
  ) {
    return value.data as T;
  }

  return value as T;
}
