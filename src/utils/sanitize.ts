/**
 * Utilidades para sanitizar datos sensibles en respuestas públicas
 */

import type { ReporteConRelaciones, ReclamoConRelaciones } from '../types/database';

/**
 * Sanitiza un reporte removiendo datos sensibles del usuario
 */
export function sanitizeReporte(reporte: ReporteConRelaciones): Omit<ReporteConRelaciones, 'usuario_correo'> {
  const { usuario_correo, ...sanitized } = reporte;
  return sanitized;
}

/**
 * Sanitiza múltiples reportes
 */
export function sanitizeReportes(reportes: ReporteConRelaciones[]): Omit<ReporteConRelaciones, 'usuario_correo'>[] {
  return reportes.map(sanitizeReporte);
}

/**
 * Sanitiza un reclamo removiendo evidencia privada y datos sensibles
 */
export function sanitizeReclamo(reclamo: ReclamoConRelaciones): Omit<ReclamoConRelaciones, 'evidencia_privada' | 'usuario_correo'> {
  const { evidencia_privada, usuario_correo, ...sanitized } = reclamo;
  return sanitized;
}

/**
 * Sanitiza múltiples reclamos
 */
export function sanitizeReclamos(reclamos: ReclamoConRelaciones[]): Omit<ReclamoConRelaciones, 'evidencia_privada' | 'usuario_correo'>[] {
  return reclamos.map(sanitizeReclamo);
}
