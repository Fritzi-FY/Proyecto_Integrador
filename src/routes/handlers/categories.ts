/**
 * Handler: GET /api/categories
 * Listar todas las categorías con caché en Workers KV
 */

import type { Env } from '../../types/env';
import { DatabaseService } from '../../services/database';
import { successResponse, methodNotAllowedResponse } from '../../utils/response';

const CACHE_KEY = 'categories:all';
const CACHE_TTL = 60; // 60 segundos

export async function handleCategories(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') {
    return methodNotAllowedResponse('GET');
  }

  let cacheHit = false;
  let categorias: any[];

  // Intentar obtener del caché
  try {
    const cached = await env.CACHE.get(CACHE_KEY, 'json');
    if (cached) {
      categorias = cached as any[];
      cacheHit = true;
    }
  } catch (error) {
    // Si KV falla, continuar sin interrumpir la aplicación
    console.warn('KV cache read failed:', error);
  }

  // Si no está en caché, obtener de D1
  if (!cacheHit || !categorias!) {
    const db = new DatabaseService(env.DB);
    categorias = await db.getCategorias();

    // Guardar en caché
    try {
      await env.CACHE.put(CACHE_KEY, JSON.stringify(categorias), {
        expirationTtl: CACHE_TTL,
      });
    } catch (error) {
      // Si KV falla, continuar sin interrumpir la aplicación
      console.warn('KV cache write failed:', error);
    }
  }

  // Incluir cabecera X-Cache
  const response = successResponse(categorias);
  response.headers.set('X-Cache', cacheHit ? 'HIT' : 'MISS');

  return response;
}
