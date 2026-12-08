/**
 * Handler: POST /api/claims
 * Crear reclamo de recuperación
 */

import type { Env } from '../../types/env';
import type { CreateReclamoDTO } from '../../types/api';
import { DatabaseService } from '../../services/database';
import { sanitizeReclamo } from '../../utils/sanitize';
import {
  successResponse,
  errorResponse,
  methodNotAllowedResponse,
} from '../../utils/response';
import { validateInput, createReclamoSchema } from '../../utils/validation';
import { checkVisitorLimit, createGuest } from '../../services/visitor';
import { verifyTurnstileToken } from '../../utils/turnstile';
import { limitBody } from '../../utils/body';
import { AuthService } from '../../services/auth';

export async function handleCreateClaim(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return methodNotAllowedResponse('POST');
  }
  if (!await checkVisitorLimit(request, env, 'claim', 10)) return errorResponse('Demasiadas solicitudes', 429);
  const limited = await limitBody(request, 8192);
  if (!limited) return errorResponse('Solicitud demasiado grande', 413);
  request = limited;

  // Parsear body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse('JSON inválido');
  }

  const validation = validateInput(createReclamoSchema, body);
  if (!validation.success) {
    return errorResponse('Revisa los datos de la solicitud e inténtalo de nuevo.');
  }

  const data = validation.data as CreateReclamoDTO;

  if (data.usuario_id) return errorResponse('Identidad especificada no permitida');
  if (!data.turnstile_token) return errorResponse('Token de verificación requerido', 403);
  const verification = await verifyTurnstileToken(data.turnstile_token, env, 'create_claim', new URL(request.url).hostname);
  if (!verification.success) return errorResponse(verification.error || 'Verificación fallida', 403);

  // Verificar que el reporte existe
  const db = new DatabaseService(env.DB);
  const reporte = await db.getReporteById(data.reporte_id);

  if (!reporte) {
    return errorResponse('Reporte no encontrado', 404);
  }

  if (reporte.tipo !== 'ENCONTRADO' || reporte.estado !== 'ACTIVO') return errorResponse('El reporte no admite solicitudes', 400);

  const auth = new AuthService(env);
  const session = await auth.validateSession(auth.extractSessionId(request));
  const userId = session?.rol === 'USUARIO' ? session.userId : null;
  if (userId && reporte.usuario_id === userId) return errorResponse('No puedes reclamar tu propio reporte');
  if (userId && (await db.getReclamos({ reporte_id: data.reporte_id, usuario_id: userId })).length) return errorResponse('Ya enviaste una solicitud para este reporte');

  let evidenceKey: string | undefined;
  let fingerprint: string | undefined;
  let guestId: number | undefined;
  let committed = false;
  // Crear reclamo
  try {
    if (!userId) {
      if (!env.SESSION_SECRET) return errorResponse('El servicio no está disponible', 503);
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const raw = `${data.reporte_id}:${data.evidencia_privada?.trim().toLowerCase().replace(/\s+/g, ' ')}`;
      const digest = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(raw)));
      fingerprint = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
      const inserted = await env.DB.prepare('INSERT OR IGNORE INTO claim_fingerprints (fingerprint, created_at) VALUES (?, ?)').bind(fingerprint, Date.now()).run();
      if (!inserted.meta.changes) return errorResponse('Ya se recibió esta solicitud');
      guestId = await createGuest(env);
    }
    const usuarioId = userId || guestId!;
    if (data.evidencia_privada) {
      evidenceKey = `privado/${crypto.randomUUID()}`;
      await env.IMAGES.put(evidenceKey, data.evidencia_privada, { httpMetadata: { contentType: 'text/plain; charset=utf-8' } });
    }
    const id = await db.createReclamo({
      reporte_id: data.reporte_id,
      usuario_id: usuarioId,
      evidencia_privada: evidenceKey,
    });
    committed = true;

    const reclamos = await db.getReclamos({ reporte_id: data.reporte_id });
    const reclamo = reclamos.find((r) => r.id === id);

    return successResponse(sanitizeReclamo(reclamo!), 'Reclamo creado exitosamente');
  } catch (error) {
    if (!committed && evidenceKey) await env.IMAGES.delete(evidenceKey).catch(() => {});
    if (!committed && guestId) await env.DB.prepare('DELETE FROM usuarios WHERE id = ?').bind(guestId).run().catch(() => {});
    if (!committed && fingerprint) await env.DB.prepare('DELETE FROM claim_fingerprints WHERE fingerprint = ?').bind(fingerprint).run().catch(() => {});
    console.error('Error creating claim:', error);
    return errorResponse('Error al crear reclamo', 500);
  }
}
