/**
 * FindIt AI - Worker Principal
 * Sistema universitario de objetos perdidos y encontrados con IA
 */

import { handleApiRequest } from './routes/api';
import type { Env } from './types/env';

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Rutas de API
    if (url.pathname.startsWith('/api/')) {
      return handleApiRequest(request, env, ctx);
    }

    // Servir archivos estáticos
    if (env.ASSETS) {
      try {
        const asset = await env.ASSETS.fetch(request);
        if (asset.status !== 404) {
          return asset;
        }
      } catch (error) {
        console.error('Error serving asset:', error);
      }
    }

    // Si no se encuentra nada, servir index.html (SPA fallback)
    if (env.ASSETS) {
      const indexRequest = new Request(new URL('/index.html', request.url), request);
      return env.ASSETS.fetch(indexRequest);
    }

    return new Response('Not Found', { status: 404 });
  },
};
