/**
 * Handler: Gestión de imágenes con R2
 * POST /api/images/upload - Subir imagen
 * GET /images/:key - Servir imagen
 */

import type { Env } from '../../types/env';
import { AuthService } from '../../services/auth';
import { limitBody } from '../../utils/body';
import {
  successResponse,
  errorResponse,
  methodNotAllowedResponse,
  unauthorizedResponse,
} from '../../utils/response';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

/**
 * Genera una clave aleatoria para R2
 */
function generateImageKey(): string {
  return `reportes/${crypto.randomUUID()}`;
}

/**
 * Verifica el tipo MIME del archivo
 */
export async function verifyFileType(file: File | Blob, declaredType: string): Promise<boolean> {
  // Verificar MIME type declarado
  if (!ALLOWED_TYPES.includes(declaredType)) {
    return false;
  }

  // Verificar magic bytes para prevenir spoofing
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return declaredType === 'image/jpeg';
  }

  // PNG: 89 50 4E 47
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return declaredType === 'image/png';
  }

  // WebP: 52 49 46 46 ... 57 45 42 50
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return declaredType === 'image/webp';
  }

  return false;
}

/**
 * POST /api/images/upload
 * Sube una imagen a R2 y retorna la clave
 */
export async function handleImageUpload(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return methodNotAllowedResponse('POST');
  }

  const { checkVisitorLimit } = await import('../../services/visitor');
  if (!await checkVisitorLimit(request, env, 'upload', 10)) return errorResponse('Demasiadas solicitudes', 429);
  const limited = await limitBody(request, MAX_FILE_SIZE + 32768);
  if (!limited) return errorResponse('Solicitud demasiado grande', 413);
  request = limited;

  // Parsear FormData
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse('FormData inválido');
  }

  const fileValue = formData.get('image');
  const token = formData.get('turnstile_token');
  if (typeof token !== 'string') return errorResponse('Token de verificación requerido', 403);
  const { verifyTurnstileToken } = await import('../../utils/turnstile');
  const verification = await verifyTurnstileToken(token, env, 'upload_image', new URL(request.url).hostname);
  if (!verification.success) return errorResponse(verification.error || 'Verificación fallida', 403);

  if (!fileValue) {
    return errorResponse('Archivo de imagen requerido');
  }

  // Verificar que es un Blob/File
  if (typeof fileValue === 'string') {
    return errorResponse('Se esperaba un archivo, no una cadena');
  }

  const file = fileValue as File;

  // Verificar tamaño
  if (file.size > MAX_FILE_SIZE) {
    return errorResponse('El archivo excede el tamaño máximo de 2 MB');
  }

  // Obtener tipo MIME
  const contentType = file.type || 'application/octet-stream';

  // Verificar tipo de archivo
  const isValidType = await verifyFileType(file, contentType);
  if (!isValidType) {
    return errorResponse('Tipo de archivo no permitido. Solo JPEG, PNG y WebP');
  }

  // Generar clave única
  const imageKey = generateImageKey();

  // Subir a R2
  try {
    await env.IMAGES.put(imageKey, file.stream(), {
      httpMetadata: {
        contentType,
      },
      customMetadata: {
        uploadedBy: 'visitor',
        uploadedAt: new Date().toISOString(),
        originalName: file.name || 'unknown',
      },
    });

    return successResponse({
      key: imageKey,
      url: `/images/${imageKey}`,
    }, 'Imagen subida exitosamente');
  } catch (error) {
    console.error('Error uploading image to R2:', error);
    return errorResponse('Error al subir la imagen', 500);
  }
}

/**
 * GET /images/:key
 * Sirve una imagen desde R2
 * Retorna 404 si no existe para que el frontend maneje el fallback
 */
export async function handleImageServe(
  request: Request,
  env: Env,
  key: string
): Promise<Response> {
  if (request.method !== 'GET') {
    return methodNotAllowedResponse('GET');
  }

  // Validar que la clave no contenga caracteres peligrosos
  if (!/^reportes\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+(?:\.[a-z0-9]+)?$/i.test(key)) {
    return errorResponse('Clave de imagen inválida', 400);
  }

  // Obtener imagen de R2
  try {
    const object = await env.IMAGES.get(key);

    if (!object) {
      // Retornar 404 para que el frontend gestione el fallback
      return errorResponse('Imagen no encontrada', 404);
    }

    // Preparar headers
    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('etag', object.httpEtag);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');

    return new Response(object.body, {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error('Error serving image from R2:', error);
    return errorResponse('Error al recuperar la imagen', 500);
  }
}

/**
 * DELETE /api/images/:key (admin only)
 * Elimina una imagen de R2
 */
export async function handleImageDelete(
  request: Request,
  env: Env,
  key: string
): Promise<Response> {
  if (request.method !== 'DELETE') {
    return methodNotAllowedResponse('DELETE');
  }

  // Verificar autenticación de admin
  const authService = new AuthService(env);
  const sessionId = authService.extractSessionId(request);
  const session = await authService.validateSession(sessionId);

  if (!session || session.rol !== 'ADMIN') {
    return unauthorizedResponse('Se requieren permisos de administrador');
  }

  // Validar clave
  if (!/^reportes\/[a-z0-9\-]+$/i.test(key)) {
    return errorResponse('Clave de imagen inválida', 400);
  }

  // Eliminar de R2
  try {
    await env.IMAGES.delete(key);
    return successResponse({ deleted: true }, 'Imagen eliminada exitosamente');
  } catch (error) {
    console.error('Error deleting image from R2:', error);
    return errorResponse('Error al eliminar la imagen', 500);
  }
}
