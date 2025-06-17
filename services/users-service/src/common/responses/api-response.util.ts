import { ApiResponse } from './api-response.interface';

export function apiResponse<T = any>(options: {
  data?: T;
  message?: string;
  statusCode?: number;
}): ApiResponse<T> {
  return {
    statusCode: options.statusCode ?? 200,
    message: options.message ?? 'Requête réussie',
    data: options.data ?? null,
  };
}
