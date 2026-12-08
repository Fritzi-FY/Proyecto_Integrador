/**
 * FindIt AI - Worker Principal
 * Sistema universitario de objetos perdidos y encontrados con IA
 */

import { handleApiRequest, handleImageRequest } from './routes/api';
import { withLogging } from './utils/logger';
import type { Env } from './types/env';

const fetchHandler = async (request: Request, env: Env, ctx: ExecutionContext): Promise<Response> => {
  const url = new URL(request.url);

  if (url.pathname === '/admin.html') {
    const { AuthService } = await import('./services/auth');
    const auth = new AuthService(env);
    const session = await auth.validateSession(auth.extractSessionId(request));
    if (!session || session.rol !== 'ADMIN') return Response.redirect(new URL('/login.html', request.url).toString(), 302);
  }

  // Rutas de API
  if (url.pathname.startsWith('/api/')) {
    return handleApiRequest(request, env, ctx);
  }

  // Rutas de imágenes
  if (url.pathname.startsWith('/images/')) {
    return handleImageRequest(request, env, ctx);
  }

  // Servir archivos estáticos
  if (env.ASSETS) {
    try {
      const asset = await env.ASSETS.fetch(request);
      if (asset.status !== 404) {
        // Si es una página HTML, inyectar TURNSTILE_SITE_KEY
        const contentType = asset.headers.get('content-type');
        if (contentType?.includes('text/html')) {
          const html = await asset.text();
          const injectedHtml = html.replace(
            '</head>',
            `<script>window.TURNSTILE_SITE_KEY = '${env.TURNSTILE_SITE_KEY || ''}';</script></head>`
          );
          return new Response(injectedHtml, {
            status: asset.status,
            statusText: asset.statusText,
            headers: asset.headers,
          });
        }
        return asset;
      }
    } catch (error) {
      console.error('Error serving asset:', error);
    }
  }

  // Si no se encuentra nada, servir index.html (SPA fallback)
  if (env.ASSETS) {
    const indexRequest = new Request(new URL('/index.html', request.url), request);
    const indexAsset = await env.ASSETS.fetch(indexRequest);
    
    // Inyectar TURNSTILE_SITE_KEY en index.html
    const contentType = indexAsset.headers.get('content-type');
    if (contentType?.includes('text/html')) {
      const html = await indexAsset.text();
      const injectedHtml = html.replace(
        '</head>',
        `<script>window.TURNSTILE_SITE_KEY = '${env.TURNSTILE_SITE_KEY || ''}';</script></head>`
      );
      return new Response(injectedHtml, {
        status: indexAsset.status,
        statusText: indexAsset.statusText,
        headers: indexAsset.headers,
      });
    }
    return indexAsset;
  }

  return new Response('Not Found', { status: 404 });
};

export default {
  // Aplicar middleware de logging
  fetch: withLogging(fetchHandler),

  /**
   * Scheduled handler - Ejecuta tareas programadas
   * Archiva reportes activos con más de 90 días
   */
  async scheduled(_event: ScheduledEvent, env: Env, _ctx: ExecutionContext): Promise<void> {
    console.log(`[CRON] Ejecutando tarea programada en ${env.ENVIRONMENT}`);

    try {
      await env.DB.prepare('DELETE FROM visitor_rate_limits WHERE expires_at < ?').bind(Date.now()).run();
      await env.DB.prepare('DELETE FROM active_sessions WHERE expires_at < ?').bind(Date.now()).run();
      const { DatabaseService } = await import('./services/database');
      const db = new DatabaseService(env.DB);

      // Calcular fecha límite (90 días atrás)
      const fechaLimite = new Date();
      fechaLimite.setDate(fechaLimite.getDate() - 90);
      const fechaLimiteStr = fechaLimite.toISOString().split('T')[0];

      // Obtener reportes activos antiguos
      const reportesAntiguos = await db.getReportes({
        estado: 'ACTIVO',
        fecha_hasta: fechaLimiteStr,
      });

      console.log(`[CRON] Encontrados ${reportesAntiguos.items.length} reportes para archivar`);

      let archivados = 0;
      for (const reporte of reportesAntiguos.items) {
        try {
          await db.updateReporte(reporte.id, { estado: 'ARCHIVADO' });
          archivados++;
        } catch (error) {
          console.error(`[CRON] Error archivando reporte ${reporte.id}:`, error);
        }
      }

      console.log(`[CRON] Archivados ${archivados} reportes exitosamente`);
    } catch (error) {
      console.error('[CRON] Error en tarea programada:', error);
      throw error;
    }
  },
};
