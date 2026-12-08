/**
 * Tipos de base de datos - FindIt
 * Mapeo directo de las tablas D1
 */

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  password_hash: string;
  rol: 'USUARIO' | 'ADMIN';
  fecha_creacion: string;
}

export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string | null;
  icono: string;
}

export interface Reporte {
  id: number;
  usuario_id: number;
  categoria_id: number;
  tipo: 'PERDIDO' | 'ENCONTRADO';
  titulo: string;
  descripcion: string;
  color: string | null;
  lugar: string;
  fecha_objeto: string;
  imagen_key: string | null;
  estado: 'ACTIVO' | 'EN_REVISION' | 'RESUELTO' | 'ARCHIVADO';
  estado_ia: 'PENDIENTE' | 'PROCESADO' | 'ERROR';
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface ReporteConRelaciones extends Reporte {
  usuario_nombre?: string;
  usuario_correo?: string;
  categoria_nombre?: string;
  categoria_icono?: string;
}

export interface Coincidencia {
  id: number;
  reporte_perdido_id: number;
  reporte_encontrado_id: number;
  similitud_coseno: number;
  estado: 'PENDIENTE' | 'CONFIRMADA' | 'DESCARTADA';
  fecha_creacion: string;
}

export interface Reclamo {
  id: number;
  reporte_id: number;
  usuario_id: number;
  evidencia_privada: string | null;
  estado: 'PENDIENTE' | 'EN_REVISION' | 'APROBADO' | 'RECHAZADO';
  fecha_creacion: string;
}

export interface ReclamoConRelaciones extends Reclamo {
  usuario_nombre?: string;
  usuario_correo?: string;
  reporte_titulo?: string;
  reporte_tipo?: string;
}
