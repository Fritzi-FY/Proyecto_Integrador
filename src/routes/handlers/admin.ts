/**
 * Handler: POST /api/admin/seed
 * Aplica seed de desarrollo (solo en modo development local)
 */

import type { Env } from '../../types/env';
import { successResponse, errorResponse } from '../../utils/response';
import { AuthService } from '../../services/auth';
import { DatabaseService } from '../../services/database';

export async function handleAdminClaims(request: Request, env: Env, id?: string): Promise<Response> {
  const auth = new AuthService(env);
  const session = await auth.validateSession(auth.extractSessionId(request));
  if (!session || session.rol !== 'ADMIN') return errorResponse('Se requieren permisos de administrador', 401);
  if (!id && request.method === 'GET') {
    const claims = await new DatabaseService(env.DB).getReclamos();
    const result = await Promise.all(claims.map(async claim => {
      const object = claim.evidencia_privada ? await env.IMAGES.get(claim.evidencia_privada) : null;
      return { id: claim.id, reporte_id: claim.reporte_id, reporte_titulo: claim.reporte_titulo, estado: claim.estado,
        fecha_creacion: claim.fecha_creacion, evidencia: object ? await object.text() : '' };
    }));
    return successResponse(result);
  }
  if (id && request.method === 'PATCH') {
    let body: { estado?: string };
    try { body = await request.json(); } catch { return errorResponse('JSON inválido'); }
    if (!['PENDIENTE', 'EN_REVISION', 'APROBADO', 'RECHAZADO'].includes(body.estado || '')) return errorResponse('Estado inválido');
    const result = await env.DB.prepare('UPDATE reclamos SET estado = ? WHERE id = ?').bind(body.estado, Number(id)).run();
    return result.meta.changes ? successResponse({ id: Number(id), estado: body.estado }) : errorResponse('Solicitud no encontrada', 404);
  }
  return errorResponse('Método no permitido', 405);
}

export async function handleApplySeed(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') {
    return errorResponse('Método no permitido', 405);
  }

  // Solo en development
  if (env.ENVIRONMENT !== 'development') {
    return errorResponse('Solo disponible en modo development', 403);
  }

  try {
    // Usuarios
    await env.DB.prepare(`
      INSERT OR IGNORE INTO usuarios (id, nombre, correo, password_hash, rol)
      VALUES
        (1, 'Ana Torres', 'ana.torres@example.com',
         '$2b$12$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', 'USUARIO'),
        (2, 'Luis Quispe', 'luis.quispe@example.com',
         '$2b$12$BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB', 'USUARIO'),
        (3, 'Admin FindIt', 'admin@findit-ai.example.com',
         '$2b$12$CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC', 'ADMIN')
    `).run();

    // Categorías
    await env.DB.prepare(`
      INSERT OR IGNORE INTO categorias (id, nombre, descripcion, icono)
      VALUES
        (1, 'Electrónica', 'Teléfonos, laptops, auriculares, cargadores y similares', '📱'),
        (2, 'Documentos', 'DNI, pasaportes, carnets universitarios, libretas, etc.', '📄'),
        (3, 'Ropa y calzado', 'Prendas, zapatos, gorros, bolsos y mochilas', '👕'),
        (4, 'Llaves', 'Llaveros, llaves de casa, candados y controles', '🔑'),
        (5, 'Mascotas', 'Animales domésticos perdidos o encontrados', '🐾'),
        (6, 'Joyas y accesorios', 'Anillos, collares, relojes, pulseras, lentes', '💍'),
        (7, 'Otros', 'Objetos que no encajan en las categorías anteriores', '📦')
    `).run();

    // Reportes (simplificado - solo algunos de ejemplo)
    await env.DB.prepare(`
      INSERT OR IGNORE INTO reportes (id, usuario_id, categoria_id, tipo, titulo, descripcion, lugar, fecha_objeto, estado)
      VALUES
        (1, 1, 1, 'PERDIDO', 'iPhone 13 Pro Azul', 'Perdido en la biblioteca central el viernes pasado', 'Biblioteca Central', '2026-12-05', 'ACTIVO'),
        (2, 1, 4, 'PERDIDO', 'Llaves con llavero rojo', 'Juego de llaves con llavero rojo de la universidad', 'Edificio de Ingeniería', '2026-12-04', 'ACTIVO'),
        (3, 2, 2, 'PERDIDO', 'Carnet universitario', 'Carnet de estudiante de Ingeniería de Sistemas', 'Cafetería Principal', '2026-12-03', 'ACTIVO'),
        (4, 2, 1, 'PERDIDO', 'AirPods Pro', 'Auriculares AirPods Pro en estuche blanco', 'Salón 301', '2026-12-02', 'ACTIVO'),
        (5, 1, 3, 'PERDIDO', 'Mochila negra Adidas', 'Mochila deportiva con materiales de clase', 'Gimnasio', '2026-12-01', 'ACTIVO'),
        (6, 2, 1, 'ENCONTRADO', 'iPhone negro', 'Encontrado en la biblioteca, pantalla con protector', 'Biblioteca Central', '2026-12-06', 'ACTIVO'),
        (7, 1, 4, 'ENCONTRADO', 'Llaves con llavero', 'Encontradas cerca de la entrada principal', 'Entrada Principal', '2026-12-05', 'ACTIVO'),
        (8, 2, 2, 'ENCONTRADO', 'DNI', 'Documento de identidad encontrado en el piso', 'Pasillo Central', '2026-12-04', 'ACTIVO'),
        (9, 1, 1, 'ENCONTRADO', 'Auriculares inalámbricos', 'Auriculares blancos en estuche', 'Salón 302', '2026-12-03', 'ACTIVO'),
        (10, 2, 3, 'ENCONTRADO', 'Mochila deportiva', 'Mochila negra con logo', 'Gimnasio', '2026-12-02', 'ACTIVO')
    `).run();

    return successResponse(
      {
        usuarios: 3,
        categorias: 7,
        reportes: 10,
      },
      'Seed aplicado exitosamente'
    );
  } catch (error) {
    console.error('Error aplicando seed:', error);
    return errorResponse('Error al aplicar seed', 500);
  }
}

/**
 * Handler: DELETE /api/admin/claims
 * Limpia todos los reclamos (solo en modo development local)
 */
export async function handleCleanClaims(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'DELETE') {
    return errorResponse('Método no permitido', 405);
  }

  // Solo en development
  if (env.ENVIRONMENT !== 'development') {
    return errorResponse('Solo disponible en modo development', 403);
  }

  try {
    const result = await env.DB.prepare('DELETE FROM reclamos WHERE id > 0').run();
    
    return successResponse(
      {
        deleted: result.meta.changes || 0,
      },
      'Reclamos eliminados'
    );
  } catch (error) {
    console.error('Error limpiando claims:', error);
    return errorResponse('Error al limpiar claims', 500);
  }
}
