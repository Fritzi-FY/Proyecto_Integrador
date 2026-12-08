/**
 * Handler: GET /api/info
 * Información del sistema y endpoints disponibles
 */

import type { Env } from '../../types/env';
import type { InfoResponse } from '../../types/api';
import { successResponse, methodNotAllowedResponse } from '../../utils/response';

export async function handleInfo(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') {
    return methodNotAllowedResponse('GET');
  }

  const info: InfoResponse = {
    service: 'FindIt',
    version: '1.0.0',
    environment: env.ENVIRONMENT,
    turnstile_site_key: env.TURNSTILE_SITE_KEY || '',
    features: {
      auth: !!env.ADMIN_SECRET || env.ALLOW_TEST_USER === 'true',
      uploads: !!env.IMAGES, // R2 disponible si existe el binding IMAGES
      suggestions: true,
    },
    endpoints: [
      'GET /api/health',
      'GET /api/info',
      'GET /api/categories',
      'GET /api/reports',
      'GET /api/reports/:id',
      'POST /api/reports',
      'PUT /api/reports/:id',
      'PATCH /api/reports/:id/status',
      'GET /api/stats',
      'POST /api/claims',
      'POST /api/images/upload',
      'GET /images/:key',
      'DELETE /api/images/:key',
    ],
  };

  return successResponse(info);
}
