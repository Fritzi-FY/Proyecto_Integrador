/**
 * Handler: Autenticación
 * POST /api/auth/login - Login
 * POST /api/auth/logout - Logout
 * GET /api/auth/session - Obtener sesión actual
 */

import type { Env } from '../../types/env';
import { AuthService } from '../../services/auth';
import { checkVisitorLimit } from '../../services/visitor';
import { hashPassword, verifyPassword } from '../../services/password';
import { verifyTurnstileToken } from '../../utils/turnstile';
import { z } from 'zod';
import { limitBody } from '../../utils/body';

const adminEmails = new Set(['admin@findit.local', 'admin@findit-ai.example.com']);
const registerSchema = z.object({ nombre: z.string().trim().min(2, 'Escribe al menos 2 caracteres.').max(120, 'El nombre no puede superar 120 caracteres.'), correo: z.string().trim().email('Introduce un correo válido.').max(254, 'El correo es demasiado largo.'), password: z.string().min(12, 'La contraseña debe tener al menos 12 caracteres.').max(128, 'La contraseña no puede superar 128 caracteres.'), confirm_password: z.string().max(128), turnstile_token: z.string().min(1, 'Completa la verificación de seguridad.').max(2048) }).refine(data => data.password === data.confirm_password, { path: ['confirm_password'], message: 'Las contraseñas no coinciden.' });

function fieldError(field: string, message: string, status = 400): Response {
  return Response.json({ status: 'error', error: message, field_errors: { [field]: message } }, { status });
}

export async function handleRegister(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return methodNotAllowedResponse('POST');
  if (!await checkVisitorLimit(request, env, 'register', 5)) return errorResponse('Demasiados intentos. Inténtalo más tarde.', 429);
  const limited = await limitBody(request, 8192);
  if (!limited) return errorResponse('Solicitud demasiado grande', 413);
  request = limited;
  let raw: unknown; try { raw = await request.json(); } catch { return errorResponse('Datos inválidos'); }
  const result = registerSchema.safeParse(raw);
  if (!result.success) {
    const fields: Record<string, string> = {};
    for (const issue of result.error.issues) { const field = String(issue.path[0] || 'form'); if (!fields[field]) fields[field] = issue.message; }
    return Response.json({ status: 'error', error: 'Revisa los campos indicados.', field_errors: fields }, { status: 400 });
  }
  const { nombre, password, turnstile_token } = result.data;
  const correo = result.data.correo.toLowerCase();
  if (adminEmails.has(correo) || correo.endsWith('@guest.invalid')) return fieldError('correo', 'Este correo está reservado.');
  const verified = await verifyTurnstileToken(turnstile_token, env, 'register', new URL(request.url).hostname);
  if (!verified.success) return fieldError('turnstile_token', verified.error || 'No se pudo completar la verificación de seguridad.', 403);
  if (!env.SESSION_SECRET) return errorResponse('El acceso no está disponible', 503);
  try {
    const existing = await env.DB.prepare('SELECT id FROM usuarios WHERE correo = ?').bind(correo).first();
    if (existing) return fieldError('correo', 'Este correo ya tiene una cuenta. Inicia sesión.', 409);
    const hash = await hashPassword(password);
    const created = await env.DB.prepare("INSERT INTO usuarios (nombre, correo, password_hash, rol) VALUES (?, ?, ?, 'USUARIO')").bind(nombre, correo, hash).run();
    let token: string;
    try { token = await new AuthService(env).createUserSession(Number(created.meta.last_row_id)); }
    catch { return successResponse({ rol: 'USUARIO', login_required: true }, 'Cuenta creada. Inicia sesión.'); }
    const response = successResponse({ rol: 'USUARIO' }, 'Cuenta creada');
    response.headers.set('Set-Cookie', `session=${token}; ${getCookieOptions(request)}`);
    return response;
  } catch (error) {
    if (error instanceof Error && /UNIQUE constraint failed: usuarios\.correo/i.test(error.message)) return fieldError('correo', 'Este correo ya tiene una cuenta. Inicia sesión.', 409);
    console.error('No se pudo crear la cuenta', error instanceof Error ? error.name : 'Error');
    return errorResponse('El servicio no pudo crear la cuenta. Inténtalo de nuevo más tarde.', 500);
  }
}
import {
  successResponse,
  errorResponse,
  methodNotAllowedResponse,
  unauthorizedResponse,
} from '../../utils/response';

/**
 * POST /api/auth/login
 * Login con secreto de admin o usuario de prueba (dev only)
 */
export async function handleLogin(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return methodNotAllowedResponse('POST');
  }

  const limited = await limitBody(request, 8192);
  if (!limited) return errorResponse('Solicitud demasiado grande', 413);
  request = limited;

  let body: any;
  try {
    body = await request.json();
  } catch {
    return errorResponse('JSON inválido');
  }

  const { secret, testUser, correo, password } = body;

  const authService = new AuthService(env);

  // Intentar login de admin
  if (secret || (typeof correo === 'string' && adminEmails.has(correo.trim().toLowerCase()))) {
    if (!await checkVisitorLimit(request, env, 'admin-login', 10)) return errorResponse('Demasiados intentos', 429);
    if (!await authService.verifyAdminSecret(secret || password)) {
      return unauthorizedResponse('Credenciales inválidas');
    }

    const sessionId = await authService.createAdminSession();
    const session = await authService.validateSession(sessionId);

    const response = successResponse(
      {
        userId: session!.userId,
        rol: session!.rol,
      },
      'Login exitoso'
    );

    // Configurar cookie de sesión
    const cookieOptions = getCookieOptions(request);
    response.headers.set('Set-Cookie', `session=${sessionId}; ${cookieOptions}`);

    return response;
  }

  if (typeof correo === 'string' && typeof password === 'string' && correo.length <= 254 && password.length <= 128) {
    if (!await checkVisitorLimit(request, env, 'user-login', 10)) return errorResponse('Demasiados intentos. Inténtalo más tarde.', 429);
    const user = await env.DB.prepare('SELECT id, password_hash, rol FROM usuarios WHERE correo = ?').bind(correo.trim().toLowerCase()).first<{id:number; password_hash:string; rol:string}>();
    if (!user || user.rol !== 'USUARIO' || !await verifyPassword(password, user.password_hash)) return unauthorizedResponse('Credenciales inválidas');
    const sessionId = await authService.createUserSession(user.id);
    const response = successResponse({ userId: user.id, rol: 'USUARIO' }, 'Login exitoso');
    response.headers.set('Set-Cookie', `session=${sessionId}; ${getCookieOptions(request)}`);
    return response;
  }

  // Usuario de prueba (solo development local)
  if (testUser) {
    const sessionId = await authService.createTestUserSession();
    if (!sessionId) {
      return unauthorizedResponse('Usuario de prueba no disponible en este ambiente');
    }

    const session = await authService.validateSession(sessionId);

    const response = successResponse(
      {
        userId: session!.userId,
        rol: session!.rol,
      },
      'Login de prueba exitoso'
    );

    const cookieOptions = getCookieOptions(request);
    response.headers.set('Set-Cookie', `session=${sessionId}; ${cookieOptions}`);

    return response;
  }

  return errorResponse('Se requiere secret o testUser');
}

export async function handleAccount(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') return methodNotAllowedResponse('GET');
  const auth = new AuthService(env);
  const session = await auth.validateSession(auth.extractSessionId(request));
  if (!session || session.rol !== 'USUARIO') return unauthorizedResponse('Inicia sesión para consultar tu cuenta');
  const user = await env.DB.prepare('SELECT id, nombre, correo FROM usuarios WHERE id = ?').bind(session.userId).first();
  if (!user) return unauthorizedResponse('Sesión inválida');
  const reports = await env.DB.prepare('SELECT id, titulo, tipo, estado, fecha_objeto FROM reportes WHERE usuario_id = ? ORDER BY fecha_creacion DESC').bind(session.userId).all();
  const claims = await env.DB.prepare('SELECT c.id, c.reporte_id, c.estado, r.titulo FROM reclamos c JOIN reportes r ON r.id = c.reporte_id WHERE c.usuario_id = ? ORDER BY c.fecha_creacion DESC').bind(session.userId).all();
  return successResponse({ usuario: user, reportes: reports.results, reclamos: claims.results });
}

/**
 * POST /api/auth/logout
 * Cierra la sesión actual
 */
export async function handleLogout(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return methodNotAllowedResponse('POST');
  }

  const authService = new AuthService(env);
  const sessionId = authService.extractSessionIdFromCookie(request);

  if (sessionId) {
    await authService.invalidateSession(sessionId);
  }

  const response = successResponse(null, 'Logout exitoso');

  // Eliminar cookie de sesión
  const cookieOptions = getCookieOptions(request);
  response.headers.set(
    'Set-Cookie',
    `session=; ${cookieOptions}; Max-Age=0`
  );

  return response;
}

/**
 * GET /api/auth/session
 * Obtiene información de la sesión actual
 */
export async function handleGetSession(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') {
    return methodNotAllowedResponse('GET');
  }

  const authService = new AuthService(env);
  const sessionId = authService.extractSessionIdFromCookie(request);
  const session = await authService.validateSession(sessionId);

  if (!session) {
    return unauthorizedResponse('No hay sesión activa');
  }

  return successResponse({
    userId: session.userId,
    rol: session.rol,
    expiresAt: session.expiresAt,
  });
}

/**
 * Genera opciones de cookie según el ambiente
 */
function getCookieOptions(request: Request): string {
  const isProduction = new URL(request.url).protocol === 'https:';

  const options = [
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    'Max-Age=86400', // 24 horas
  ];

  if (isProduction) {
    options.push('Secure');
  }

  return options.join('; ');
}
