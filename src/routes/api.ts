/**
 * Enrutador de API
 * Maneja todas las rutas /api/*
 */

import type { Env } from '../types/env';

export async function handleApiRequest(
  request: Request,
  env: Env,
  _ctx: ExecutionContext
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;

  // Endpoint de migración local: solo disponible en development
  if (path === '/api/dev/migrate' && request.method === 'POST') {
    if (env.ENVIRONMENT !== 'development') {
      return new Response(
        JSON.stringify({ status: 'error', service: 'FindIt AI', error: 'Only available in development' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return runMigration(env, request);
  }

  // Health check endpoint: solo GET, otros métodos → 405
  if (path === '/api/health') {
    if (request.method === 'GET') {
      return handleHealthCheck(env);
    }
    return methodNotAllowed('GET');
  }

  // Ruta no encontrada
  return new Response(
    JSON.stringify({
      status: 'error',
      service: 'FindIt AI',
      error: 'Endpoint not found',
      path
    }),
    {
      status: 404,
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );
}

/**
 * Ejecuta un bloque SQL en el D1 local para verificar sintaxis (solo development).
 * Acepta { sql: string } en el body. Divide por ; al final de línea y usa batch().
 */
async function runMigration(env: Env, request: Request): Promise<Response> {
  try {
    const body = await request.json() as { sql?: string };
    const sql = typeof body.sql === 'string' ? body.sql : '';
    if (!sql || sql.trim().length === 0) {
      return new Response(
        JSON.stringify({ status: 'error', service: 'FindIt AI', error: 'Missing sql field' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    // Dividir en statements individuales excluyendo comentarios y líneas vacías
    const statements = sql
      .split(/;\s*(?:\r?\n|$)/)
      .map((s: string) => s.replace(/--[^\n]*/g, '').trim())
      .filter((s: string) => s.length > 0);

    const results: { sql: string; ok: boolean; rows?: unknown[]; error?: string }[] = [];
    for (const stmt of statements) {
      try {
        const { results: rows } = await env.DB.prepare(stmt).all();
        results.push({
          sql: stmt.substring(0, 80) + (stmt.length > 80 ? '…' : ''),
          ok: true,
          rows: rows && rows.length > 0 ? rows : undefined,
        });
      } catch (err) {
        results.push({
          sql: stmt.substring(0, 80) + (stmt.length > 80 ? '…' : ''),
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
    const errors = results.filter(r => !r.ok);
    return new Response(
      JSON.stringify({
        status: errors.length === 0 ? 'ok' : 'error',
        service: 'FindIt AI',
        total: results.length,
        errors: errors.length,
        results,
      }),
      {
        status: errors.length === 0 ? 200 : 207,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ status: 'error', service: 'FindIt AI', error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

/**
 * Respuesta 405 Method Not Allowed con cabecera Allow
 */
function methodNotAllowed(allowed: string): Response {
  return new Response(
    JSON.stringify({
      status: 'error',
      service: 'FindIt AI',
      error: 'Method not allowed',
      allowed
    }),
    {
      status: 405,
      headers: {
        'Content-Type': 'application/json',
        'Allow': allowed,
      },
    }
  );
}

/**
 * Health check endpoint
 * Nota: la consulta a D1 se ejecuta contra el binding DB. En desarrollo
 * local (cf dev) ese binding es una simulación local de D1, no la base
 * remota correspondiente al ambiente. Por eso no se declara "operational".
 */
const D1_BY_ENVIRONMENT: Record<string, string> = {
  development: 'findit-ai-db-dev',
  qa: 'findit-ai-db-qa',
  production: 'findit-ai-db-prod',
};

async function handleHealthCheck(env: Env): Promise<Response> {
  try {
    // Consulta real al binding D1 (local en cf dev, remota tras deploy)
    const dbCheck = await env.DB.prepare('SELECT 1 as status_check').first();

    return new Response(
      JSON.stringify({
        status: 'ok',
        service: 'FindIt AI',
        timestamp: new Date().toISOString(),
        worker: 'running',
        environment: env.ENVIRONMENT,
        logLevel: env.LOG_LEVEL,
        d1: {
          binding: 'DB',
          database: D1_BY_ENVIRONMENT[env.ENVIRONMENT] ?? 'unknown',
          query: dbCheck?.status_check === 1 ? 'ok' : 'failed',
          environment: 'local-simulation'
        }
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        status: 'error',
        service: 'FindIt AI',
        timestamp: new Date().toISOString(),
        worker: 'running',
        environment: env.ENVIRONMENT,
        logLevel: env.LOG_LEVEL,
        d1: {
          binding: 'DB',
          database: D1_BY_ENVIRONMENT[env.ENVIRONMENT] ?? 'unknown',
          query: 'failed',
          environment: 'local-simulation'
        },
        error: error instanceof Error ? error.message : 'Unknown error'
      }),
      {
        status: 503,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }
}
