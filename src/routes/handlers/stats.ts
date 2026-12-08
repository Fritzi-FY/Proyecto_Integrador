/**
 * Handler: GET /api/stats
 * Estadísticas del sistema
 */

import type { Env } from '../../types/env';
import { DatabaseService } from '../../services/database';
import { successResponse, methodNotAllowedResponse } from '../../utils/response';

export async function handleStats(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') {
    return methodNotAllowedResponse('GET');
  }

  const db = new DatabaseService(env.DB);
  const stats = await db.getStats();

  return successResponse(stats);
}
