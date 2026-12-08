/**
 * Handlers de reportes
 * GET /api/reports - Listar reportes
 * GET /api/reports/:id - Obtener reporte específico
 * POST /api/reports - Crear reporte
 * PUT /api/reports/:id - Actualizar reporte
 * PATCH /api/reports/:id/status - Cambiar estado
 */

import type { Env } from '../../types/env';
import type { CreateReporteDTO, UpdateReporteDTO, UpdateEstadoReporteDTO } from '../../types/api';
import { DatabaseService } from '../../services/database';
import { SuggestionsService } from '../../services/suggestions';
import { AuthService } from '../../services/auth';
import { checkVisitorLimit, createGuest } from '../../services/visitor';
import { verifyFileType } from './images';
import { verifyTurnstileToken } from '../../utils/turnstile';
import { limitBody } from '../../utils/body';
import { sanitizeReporte, sanitizeReportes } from '../../utils/sanitize';
import {
  successResponse,
  errorResponse,
  notFoundResponse,
  methodNotAllowedResponse,
  unauthorizedResponse,
} from '../../utils/response';
import {
  validateInput,
  createReporteSchema,
  updateReporteSchema,
  updateEstadoReporteSchema,
  reportesFilterSchema,
  idSchema,
} from '../../utils/validation';

/**
 * GET /api/reports - Listar reportes con filtros
 */
export async function handleListReports(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') {
    return methodNotAllowedResponse('GET');
  }

  const url = new URL(request.url);
  const params = Object.fromEntries(url.searchParams.entries());

  const validation = validateInput(reportesFilterSchema, params);
  if (!validation.success) {
    return errorResponse('Revisa los campos del reporte e inténtalo de nuevo.');
  }

  const db = new DatabaseService(env.DB);
  const result = await db.getReportes(validation.data);

  // Sanitizar reportes para remover datos sensibles
  const sanitizedResult = {
    ...result,
    items: sanitizeReportes(result.items),
  };

  return successResponse(sanitizedResult);
}

/**
 * GET /api/reports/:id - Obtener reporte específico con sugerencias
 */
export async function handleGetReport(
  request: Request,
  env: Env,
  id: string
): Promise<Response> {
  if (request.method !== 'GET') {
    return methodNotAllowedResponse('GET');
  }

  const idValidation = validateInput(idSchema, id);
  if (!idValidation.success) {
    return errorResponse('ID inválido');
  }

  const reporteId = idValidation.data;
  const db = new DatabaseService(env.DB);
  const reporte = await db.getReporteById(reporteId);

  if (!reporte) {
    return notFoundResponse('Reporte no encontrado');
  }

  // Obtener sugerencias de reportes relacionados
  const suggestionsService = new SuggestionsService(env.DB);
  const sugerencias = await suggestionsService.getSugerencias(reporteId);

  return successResponse({
    reporte: sanitizeReporte(reporte),
    sugerencias,
  });
}

/**
 * POST /api/reports - Crear reporte
 */
export async function handleCreateReport(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return methodNotAllowedResponse('POST');
  }
  if (!await checkVisitorLimit(request, env, 'report', 10)) return errorResponse('Demasiadas solicitudes', 429);
  const limited = await limitBody(request, 2 * 1024 * 1024 + 32768);
  if (!limited) return errorResponse('Solicitud demasiado grande', 413);
  request = limited;

  // Parsear body
  let body: unknown;
  let image: File | null = null;
  try {
    if ((request.headers.get('content-type') || '').includes('multipart/form-data')) {
      const form = await request.formData();
      const raw = form.get('data');
      if (typeof raw !== 'string') return errorResponse('Datos requeridos');
      body = JSON.parse(raw);
      const value = form.get('image');
      if (value && typeof value !== 'string') image = value as File;
      else if (value) return errorResponse('Imagen inválida');
    } else body = await request.json();
  } catch {
    return errorResponse('JSON inválido');
  }

  const validation = validateInput(createReporteSchema, body);
  if (!validation.success) {
    return errorResponse('Revisa los campos del reporte e inténtalo de nuevo.');
  }

  const data = validation.data as CreateReporteDTO;

  if (data.usuario_id || data.imagen_key) return errorResponse('Identidad o imagen externa no permitida', 400);
  if (!data.turnstile_token) return errorResponse('Token de verificación requerido', 403);
  const verification = await verifyTurnstileToken(data.turnstile_token, env, 'create_report', new URL(request.url).hostname);
  if (!verification.success) return errorResponse(verification.error || 'Verificación fallida', 403);
  if (image && (image.size > 2 * 1024 * 1024 || !await verifyFileType(image, image.type))) return errorResponse('Imagen inválida o mayor de 2 MB');

  // Verificar que la categoría existe
  const db = new DatabaseService(env.DB);
  const categoria = await db.getCategoriaById(data.categoria_id);
  if (!categoria) {
    return errorResponse('Categoría no encontrada', 404);
  }

  // Crear reporte
  let imageKey: string | undefined;
  let usuarioId: number | undefined;
  let guest = false;
  let committed = false;
  try {
    const auth = new AuthService(env);
    const session = await auth.validateSession(auth.extractSessionId(request));
    if (session?.rol === 'USUARIO') usuarioId = session.userId;
    else { usuarioId = await createGuest(env); guest = true; }
    if (image) {
      imageKey = `reportes/${crypto.randomUUID()}`;
      await env.IMAGES.put(imageKey, image.stream(), { httpMetadata: { contentType: image.type } });
    }
    const id = await db.createReporte({
      usuario_id: usuarioId,
      categoria_id: data.categoria_id,
      tipo: data.tipo,
      titulo: data.titulo,
      descripcion: data.descripcion,
      color: data.color,
      lugar: data.lugar,
      fecha_objeto: data.fecha_objeto,
      imagen_key: imageKey,
    });
    committed = true;

    const reporte = await db.getReporteById(id);

    return successResponse(sanitizeReporte(reporte!), 'Reporte creado exitosamente');
  } catch (error) {
    console.error('Error creating report:', error);
    if (!committed && imageKey) await env.IMAGES.delete(imageKey).catch(() => {});
    if (!committed && guest && usuarioId) await env.DB.prepare('DELETE FROM usuarios WHERE id = ?').bind(usuarioId).run().catch(() => {});
    
    return errorResponse('Error al crear reporte', 500);
  }
}

/**
 * PUT /api/reports/:id - Actualizar reporte
 */
export async function handleUpdateReport(
  request: Request,
  env: Env,
  id: string
): Promise<Response> {
  if (request.method !== 'PUT') {
    return methodNotAllowedResponse('PUT');
  }

  const idValidation = validateInput(idSchema, id);
  if (!idValidation.success) {
    return errorResponse('ID inválido');
  }

  const reporteId = idValidation.data;

  // Parsear body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse('JSON inválido');
  }

  const validation = validateInput(updateReporteSchema, body);
  if (!validation.success) {
    return errorResponse(validation.error);
  }

  const data = validation.data as UpdateReporteDTO;

  // Verificar autenticación
  const authService = new AuthService(env);
  const sessionId = authService.extractSessionId(request);
  const session = await authService.validateSession(sessionId);

  if (!session) {
    return unauthorizedResponse('Sesión requerida');
  }

  // Verificar que el reporte existe
  const db = new DatabaseService(env.DB);
  const reporte = await db.getReporteById(reporteId);

  if (!reporte) {
    return notFoundResponse('Reporte no encontrado');
  }

  // Verificar permisos: solo el dueño o admin pueden actualizar
  if (session.rol !== 'ADMIN') {
    return errorResponse('No tienes permiso para actualizar este reporte', 403);
  }

  // Si se cambia categoría, verificar que existe
  if (data.categoria_id) {
    const categoria = await db.getCategoriaById(data.categoria_id);
    if (!categoria) {
      return errorResponse('Categoría no encontrada', 404);
    }
  }

  // Actualizar
  try {
    const updated = await db.updateReporte(reporteId, data);

    if (!updated) {
      return errorResponse('No se realizaron cambios');
    }

    const reporteActualizado = await db.getReporteById(reporteId);

    return successResponse(sanitizeReporte(reporteActualizado!), 'Reporte actualizado exitosamente');
  } catch (error) {
    console.error('Error updating report:', error);
    return errorResponse('Error al actualizar reporte', 500);
  }
}

/**
 * PATCH /api/reports/:id/status - Cambiar estado
 */
export async function handleUpdateReportStatus(
  request: Request,
  env: Env,
  id: string
): Promise<Response> {
  if (request.method !== 'PATCH') {
    return methodNotAllowedResponse('PATCH');
  }

  const idValidation = validateInput(idSchema, id);
  if (!idValidation.success) {
    return errorResponse('ID inválido');
  }

  const reporteId = idValidation.data;

  // Parsear body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse('JSON inválido');
  }

  const validation = validateInput(updateEstadoReporteSchema, body);
  if (!validation.success) {
    return errorResponse(validation.error);
  }

  const data = validation.data as UpdateEstadoReporteDTO;

  // Verificar autenticación
  const authService = new AuthService(env);
  const sessionId = authService.extractSessionId(request);
  const session = await authService.validateSession(sessionId);

  if (!session) {
    return unauthorizedResponse('Sesión requerida');
  }

  // Verificar que el reporte existe
  const db = new DatabaseService(env.DB);
  const reporte = await db.getReporteById(reporteId);

  if (!reporte) {
    return notFoundResponse('Reporte no encontrado');
  }

  // Verificar permisos: solo el dueño o admin pueden cambiar estado
  if (session.rol !== 'ADMIN') {
    return errorResponse('No tienes permiso para cambiar el estado', 403);
  }

  // Actualizar estado
  try {
    const updated = await db.updateEstadoReporte(reporteId, data.estado);

    if (!updated) {
      return errorResponse('No se pudo actualizar el estado');
    }

    const reporteActualizado = await db.getReporteById(reporteId);

    return successResponse(sanitizeReporte(reporteActualizado!), 'Estado actualizado exitosamente');
  } catch (error) {
    console.error('Error updating status:', error);
    return errorResponse('Error al actualizar estado', 500);
  }
}
