/**
 * Enrutador de API
 * Maneja todas las rutas /api/* y /images/*
 */

import type { Env } from '../types/env';
import { handleInfo } from './handlers/info';
import { handleCategories } from './handlers/categories';
import { handleStats } from './handlers/stats';
import {
  handleListReports,
  handleGetReport,
  handleCreateReport,
  handleUpdateReport,
  handleUpdateReportStatus,
} from './handlers/reports';
import { handleCreateClaim } from './handlers/claims';
import { handleImageServe, handleImageDelete } from './handlers/images';
import { handleLogin, handleLogout, handleGetSession, handleRegister, handleAccount } from './handlers/auth';
import { errorResponse, methodNotAllowedResponse } from '../utils/response';
import { handleAdminClaims } from './handlers/admin';

export async function handleApiRequest(
  request: Request,
  env: Env,
  _ctx: ExecutionContext
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const origin = request.headers.get('Origin');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && origin && origin !== url.origin) {
    return errorResponse('Origen no permitido', 403);
  }

  // Health check
  if (path === '/api/health') {
    if (request.method === 'GET') {
      return handleHealthCheck(env);
    }
    return methodNotAllowedResponse('GET');
  }

  // Info
  if (path === '/api/info') {
    return handleInfo(request, env);
  }

  // Auth
  if (path === '/api/auth/login') {
    return handleLogin(request, env);
  }
  if (path === '/api/auth/register') return handleRegister(request, env);
  if (path === '/api/auth/account') return handleAccount(request, env);

  if (path === '/api/auth/logout') {
    return handleLogout(request, env);
  }

  if (path === '/api/auth/session') {
    return handleGetSession(request, env);
  }

  const adminClaimsMatch = path.match(/^\/api\/admin\/claims(?:\/(\d+))?$/);
  if (adminClaimsMatch) return handleAdminClaims(request, env, adminClaimsMatch[1]);

  // Admin (solo development)
  // NOTA: Estos endpoints NO deben estar disponibles en despliegues remotos.
  // Son solo para testing local. Mover a scripts locales si se necesitan.
  /*
  if (path === '/api/admin/seed') {
    return handleApplySeed(request, env);
  }

  if (path === '/api/admin/claims') {
    return handleCleanClaims(request, env);
  }
  */

  // Categories
  if (path === '/api/categories') {
    return handleCategories(request, env);
  }

  // Stats
  if (path === '/api/stats') {
    return handleStats(request, env);
  }

  // Image upload
  if (path === '/api/images/upload') {
    return errorResponse('Adjunta la fotografía al publicar el reporte.', 410);
  }

  // Image delete
  const imageDeleteMatch = path.match(/^\/api\/images\/(reportes\/[a-z0-9\-]+)$/i);
  if (imageDeleteMatch) {
    const key = imageDeleteMatch[1]!;
    return handleImageDelete(request, env, key);
  }

  // Reports - Lista
  if (path === '/api/reports' && !path.includes('/api/reports/')) {
    if (request.method === 'GET') {
      return handleListReports(request, env);
    }
    if (request.method === 'POST') {
      return handleCreateReport(request, env);
    }
    return methodNotAllowedResponse('GET, POST');
  }

  // Reports - Detalle y operaciones
  const reportMatch = path.match(/^\/api\/reports\/(\d+)$/);
  if (reportMatch) {
    const id = reportMatch[1]!;
    if (request.method === 'GET') {
      return handleGetReport(request, env, id);
    }
    if (request.method === 'PUT') {
      return handleUpdateReport(request, env, id);
    }
    return methodNotAllowedResponse('GET, PUT');
  }

  // Reports - Cambiar estado
  const statusMatch = path.match(/^\/api\/reports\/(\d+)\/status$/);
  if (statusMatch) {
    const id = statusMatch[1]!;
    return handleUpdateReportStatus(request, env, id);
  }

  // Claims
  if (path === '/api/claims') {
    return handleCreateClaim(request, env);
  }

  // Ruta no encontrada
  return errorResponse('Endpoint not found', 404);
}

/**
 * Maneja rutas de imágenes /images/:key
 */
export async function handleImageRequest(
  request: Request,
  env: Env,
  _ctx: ExecutionContext
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;

  const match = path.match(/^\/images\/(reportes\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+(?:\.[a-z0-9]+)?)$/i);
  if (match) {
    const key = match[1]!;
    return handleImageServe(request, env, key);
  }

  return errorResponse('Image not found', 404);
}

/**
 * Health check endpoint
 */
const D1_BY_ENVIRONMENT: Record<string, string> = {
  development: 'findit-ai-db-dev',
  qa: 'findit-ai-db-qa',
  production: 'findit-ai-db-prod',
};

async function handleHealthCheck(env: Env): Promise<Response> {
  try {
    const dbCheck = await env.DB.prepare('SELECT 1 as status_check').first();

    return new Response(
      JSON.stringify({
        status: 'ok',
        service: 'FindIt',
        timestamp: new Date().toISOString(),
        worker: 'running',
        environment: env.ENVIRONMENT,
        logLevel: env.LOG_LEVEL,
        d1: {
          binding: 'DB',
          database: D1_BY_ENVIRONMENT[env.ENVIRONMENT] ?? 'unknown',
          query: dbCheck?.status_check === 1 ? 'ok' : 'failed',
        },
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        status: 'error',
        service: 'FindIt',
        timestamp: new Date().toISOString(),
        worker: 'running',
        environment: env.ENVIRONMENT,
        d1: {
          binding: 'DB',
          database: D1_BY_ENVIRONMENT[env.ENVIRONMENT] ?? 'unknown',
          query: 'failed',
        },
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
