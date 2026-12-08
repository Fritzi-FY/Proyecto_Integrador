/**
 * Helpers para respuestas HTTP consistentes
 */

import type { ApiResponse } from '../types/api';

export function jsonResponse<T>(
  data: ApiResponse<T>,
  status = 200,
  headers: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  });
}

export function successResponse<T>(data: T, message?: string): Response {
  return jsonResponse({
    status: 'ok',
    data,
    message,
    timestamp: new Date().toISOString(),
  });
}

export function errorResponse(error: string, status = 400): Response {
  return jsonResponse(
    {
      status: 'error',
      error,
      timestamp: new Date().toISOString(),
    },
    status
  );
}

export function notFoundResponse(message = 'Resource not found'): Response {
  return errorResponse(message, 404);
}

export function methodNotAllowedResponse(allowed: string): Response {
  return jsonResponse(
    {
      status: 'error',
      error: 'Method not allowed',
    },
    405,
    { Allow: allowed }
  );
}

export function unauthorizedResponse(message = 'Unauthorized'): Response {
  return errorResponse(message, 401);
}

export function forbiddenResponse(message = 'Forbidden'): Response {
  return errorResponse(message, 403);
}
