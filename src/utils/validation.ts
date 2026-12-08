/**
 * Esquemas de validación con Zod
 */

import { z } from 'zod';

// Validación de fecha YYYY-MM-DD
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

// Esquema para crear reporte
export const createReporteSchema = z.object({
  turnstile_token: z.string().optional(),
  tipo: z.enum(['PERDIDO', 'ENCONTRADO']),
  categoria_id: z.number().int().positive(),
  titulo: z.string().trim().min(3).max(140),
  descripcion: z.string().trim().min(3).max(2000),
  color: z.string().trim().min(2).max(30).optional(),
  lugar: z.string().trim().min(3).max(200),
  fecha_objeto: z.string().regex(dateRegex, 'Fecha debe ser YYYY-MM-DD'),
  imagen_key: z.string().regex(/^reportes\/[a-z0-9-]+$/i).max(512).optional(),
  // Solo en desarrollo
  usuario_id: z.number().int().positive().optional(),
});

// Esquema para actualizar reporte
export const updateReporteSchema = z.object({
  titulo: z.string().trim().min(3).max(140).optional(),
  descripcion: z.string().trim().min(3).max(2000).optional(),
  color: z.string().trim().min(2).max(30).optional(),
  lugar: z.string().trim().min(3).max(200).optional(),
  fecha_objeto: z.string().regex(dateRegex, 'Fecha debe ser YYYY-MM-DD').optional(),
  imagen_key: z.string().startsWith('reportes/').max(512).optional(),
  categoria_id: z.number().int().positive().optional(),
});

// Esquema para cambiar estado
export const updateEstadoReporteSchema = z.object({
  estado: z.enum(['ACTIVO', 'EN_REVISION', 'RESUELTO', 'ARCHIVADO']),
});

// Esquema para crear reclamo
export const createReclamoSchema = z.object({
  turnstile_token: z.string().optional(),
  reporte_id: z.number().int().positive(),
  evidencia_privada: z.string().trim().min(5).max(2000),
  // Solo en desarrollo
  usuario_id: z.number().int().positive().optional(),
});

// Esquema para filtros de reportes
export const reportesFilterSchema = z.object({
  tipo: z.enum(['PERDIDO', 'ENCONTRADO']).optional(),
  estado: z.enum(['ACTIVO', 'EN_REVISION', 'RESUELTO', 'ARCHIVADO']).optional(),
  categoria_id: z.coerce.number().int().positive().optional(),
  usuario_id: z.coerce.number().int().positive().optional(),
  search: z.string().trim().min(1).optional(),
  fecha_desde: z.string().regex(dateRegex).optional(),
  fecha_hasta: z.string().regex(dateRegex).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// Validación de ID numérico
export const idSchema = z.coerce.number().int().positive();

// Helper para validar entrada
export function validateInput<T>(schema: z.ZodSchema<T>, data: unknown): { success: true; data: T } | { success: false; error: string } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  const errors = result.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ');
  return { success: false, error: errors };
}
