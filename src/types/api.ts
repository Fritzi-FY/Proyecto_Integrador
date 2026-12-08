/**
 * Tipos de API - FindIt
 * DTOs y esquemas de entrada/salida
 */

// Respuesta estándar de la API
export interface ApiResponse<T = unknown> {
  status: 'ok' | 'error';
  data?: T;
  error?: string;
  message?: string;
  timestamp?: string;
}

// Paginación
export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Filtros de reportes
export interface ReportesFilter {
  tipo?: 'PERDIDO' | 'ENCONTRADO';
  estado?: 'ACTIVO' | 'EN_REVISION' | 'RESUELTO' | 'ARCHIVADO';
  categoria_id?: number;
  usuario_id?: number;
  search?: string; // búsqueda en titulo, descripcion, color
  fecha_desde?: string; // YYYY-MM-DD
  fecha_hasta?: string; // YYYY-MM-DD
  page?: number;
  limit?: number;
}

// DTO para crear reporte
export interface CreateReporteDTO {
  tipo: 'PERDIDO' | 'ENCONTRADO';
  categoria_id: number;
  titulo: string;
  descripcion: string;
  color?: string;
  lugar: string;
  fecha_objeto: string; // YYYY-MM-DD
  imagen_key?: string;
  // Token de Turnstile (obligatorio en ambientes remotos)
  turnstile_token?: string;
  // En desarrollo, se permite especificar usuario_id
  usuario_id?: number;
}

// DTO para actualizar reporte
export interface UpdateReporteDTO {
  titulo?: string;
  descripcion?: string;
  color?: string;
  lugar?: string;
  fecha_objeto?: string;
  imagen_key?: string;
  categoria_id?: number;
  estado?: 'ACTIVO' | 'EN_REVISION' | 'RESUELTO' | 'ARCHIVADO';
}

// DTO para cambiar estado de reporte
export interface UpdateEstadoReporteDTO {
  estado: 'ACTIVO' | 'EN_REVISION' | 'RESUELTO' | 'ARCHIVADO';
}

// DTO para crear reclamo
export interface CreateReclamoDTO {
  reporte_id: number;
  evidencia_privada?: string;
  // Token de Turnstile (obligatorio en ambientes remotos)
  turnstile_token?: string;
  // En desarrollo, se permite especificar usuario_id
  usuario_id?: number;
}

// Estadísticas
export interface StatsResponse {
  total_reportes: number;
  reportes_perdidos: number;
  reportes_encontrados: number;
  reportes_activos: number;
  reportes_resueltos: number;
  reportes_por_categoria: Array<{
    categoria_id: number;
    categoria_nombre: string;
    categoria_icono: string;
    total: number;
  }>;
  reportes_recientes: Array<{
    fecha: string; // YYYY-MM-DD
    total: number;
  }>;
}

// Info del sistema
export interface InfoResponse {
  service: string;
  version: string;
  environment: string;
  turnstile_site_key?: string;
  features: {
    auth: boolean;
    uploads: boolean;
    suggestions: boolean;
  };
  endpoints: string[];
}

// Sugerencias de reportes relacionados
export interface SugerenciaReporte {
  id: number;
  tipo: 'PERDIDO' | 'ENCONTRADO';
  titulo: string;
  descripcion: string;
  color: string | null;
  lugar: string;
  fecha_objeto: string;
  categoria_nombre: string;
  categoria_icono: string;
  score: number; // puntuación de similitud (0-100)
  motivos: string[]; // razones de la sugerencia
}
