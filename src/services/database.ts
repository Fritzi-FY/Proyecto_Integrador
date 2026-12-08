/**
 * Servicios de acceso a base de datos
 */

import type { D1Database } from '@cloudflare/workers-types';
import type {
  Usuario,
  Categoria,
  ReporteConRelaciones,
  ReclamoConRelaciones,
} from '../types/database';
import type { ReportesFilter, PaginatedResponse } from '../types/api';

export class DatabaseService {
  constructor(private db: D1Database) {}

  // ==================== CATEGORÍAS ====================

  async getCategorias(): Promise<Categoria[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM categorias ORDER BY nombre')
      .all<Categoria>();
    return results || [];
  }

  async getCategoriaById(id: number): Promise<Categoria | null> {
    const result = await this.db
      .prepare('SELECT * FROM categorias WHERE id = ?')
      .bind(id)
      .first<Categoria>();
    return result || null;
  }

  // ==================== REPORTES ====================

  async getReportes(filter: ReportesFilter): Promise<PaginatedResponse<ReporteConRelaciones>> {
    const { page = 1, limit = 20 } = filter;
    const offset = (page - 1) * limit;

    // Construir query dinámicamente
    const conditions: string[] = ['1=1'];
    const params: (string | number)[] = [];

    if (filter.tipo) {
      conditions.push('r.tipo = ?');
      params.push(filter.tipo);
    }

    if (filter.estado) {
      conditions.push('r.estado = ?');
      params.push(filter.estado);
    }

    if (filter.categoria_id) {
      conditions.push('r.categoria_id = ?');
      params.push(filter.categoria_id);
    }

    if (filter.usuario_id) {
      conditions.push('r.usuario_id = ?');
      params.push(filter.usuario_id);
    }

    if (filter.search) {
      conditions.push(
        '(r.titulo LIKE ? OR r.descripcion LIKE ? OR r.color LIKE ?)'
      );
      const searchPattern = `%${filter.search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    if (filter.fecha_desde) {
      conditions.push('r.fecha_objeto >= ?');
      params.push(filter.fecha_desde);
    }

    if (filter.fecha_hasta) {
      conditions.push('r.fecha_objeto <= ?');
      params.push(filter.fecha_hasta);
    }

    const whereClause = conditions.join(' AND ');

    // Query principal con JOIN
    const query = `
      SELECT 
        r.*,
        u.nombre as usuario_nombre,
        u.correo as usuario_correo,
        c.nombre as categoria_nombre,
        c.icono as categoria_icono
      FROM reportes r
      JOIN usuarios u ON r.usuario_id = u.id
      JOIN categorias c ON r.categoria_id = c.id
      WHERE ${whereClause}
      ORDER BY r.fecha_creacion DESC
      LIMIT ? OFFSET ?
    `;

    const countQuery = `
      SELECT COUNT(*) as total
      FROM reportes r
      WHERE ${whereClause}
    `;

    // Ejecutar queries
    const [itemsResult, countResult] = await Promise.all([
      this.db.prepare(query).bind(...params, limit, offset).all<ReporteConRelaciones>(),
      this.db.prepare(countQuery).bind(...params).first<{ total: number }>(),
    ]);

    const items = itemsResult.results || [];
    const total = countResult?.total || 0;
    const totalPages = Math.ceil(total / limit);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async getReporteById(id: number): Promise<ReporteConRelaciones | null> {
    const result = await this.db
      .prepare(
        `
      SELECT 
        r.*,
        u.nombre as usuario_nombre,
        u.correo as usuario_correo,
        c.nombre as categoria_nombre,
        c.icono as categoria_icono
      FROM reportes r
      JOIN usuarios u ON r.usuario_id = u.id
      JOIN categorias c ON r.categoria_id = c.id
      WHERE r.id = ?
    `
      )
      .bind(id)
      .first<ReporteConRelaciones>();
    return result || null;
  }

  async createReporte(data: {
    usuario_id: number;
    categoria_id: number;
    tipo: 'PERDIDO' | 'ENCONTRADO';
    titulo: string;
    descripcion: string;
    color?: string;
    lugar: string;
    fecha_objeto: string;
    imagen_key?: string;
  }): Promise<number> {
    const result = await this.db
      .prepare(
        `
      INSERT INTO reportes (
        usuario_id, categoria_id, tipo, titulo, descripcion,
        color, lugar, fecha_objeto, imagen_key
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `
      )
      .bind(
        data.usuario_id,
        data.categoria_id,
        data.tipo,
        data.titulo,
        data.descripcion,
        data.color || null,
        data.lugar,
        data.fecha_objeto,
        data.imagen_key || null
      )
      .run();

    if (!result.meta.last_row_id) {
      throw new Error('Failed to create reporte');
    }

    return result.meta.last_row_id as number;
  }

  async updateReporte(
    id: number,
    data: {
      titulo?: string;
      descripcion?: string;
      color?: string;
      lugar?: string;
      fecha_objeto?: string;
      imagen_key?: string;
      categoria_id?: number;
      estado?: 'ACTIVO' | 'EN_REVISION' | 'RESUELTO' | 'ARCHIVADO';
    }
  ): Promise<boolean> {
    const updates: string[] = [];
    const params: (string | number)[] = [];

    if (data.titulo !== undefined) {
      updates.push('titulo = ?');
      params.push(data.titulo);
    }
    if (data.descripcion !== undefined) {
      updates.push('descripcion = ?');
      params.push(data.descripcion);
    }
    if (data.color !== undefined) {
      updates.push('color = ?');
      params.push(data.color);
    }
    if (data.lugar !== undefined) {
      updates.push('lugar = ?');
      params.push(data.lugar);
    }
    if (data.fecha_objeto !== undefined) {
      updates.push('fecha_objeto = ?');
      params.push(data.fecha_objeto);
    }
    if (data.imagen_key !== undefined) {
      updates.push('imagen_key = ?');
      params.push(data.imagen_key);
    }
    if (data.categoria_id !== undefined) {
      updates.push('categoria_id = ?');
      params.push(data.categoria_id);
    }
    if (data.estado !== undefined) {
      updates.push('estado = ?');
      params.push(data.estado);
    }

    if (updates.length === 0) {
      return false;
    }

    // Actualizar fecha_actualizacion
    updates.push("fecha_actualizacion = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')");

    params.push(id);

    const result = await this.db
      .prepare(
        `UPDATE reportes SET ${updates.join(', ')} WHERE id = ?`
      )
      .bind(...params)
      .run();

    return (result.meta.changes || 0) > 0;
  }

  async updateEstadoReporte(
    id: number,
    estado: 'ACTIVO' | 'EN_REVISION' | 'RESUELTO' | 'ARCHIVADO'
  ): Promise<boolean> {
    const result = await this.db
      .prepare(
        `
      UPDATE reportes 
      SET estado = ?,
          fecha_actualizacion = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      WHERE id = ?
    `
      )
      .bind(estado, id)
      .run();

    return (result.meta.changes || 0) > 0;
  }

  async deleteReporte(id: number): Promise<boolean> {
    const result = await this.db
      .prepare('DELETE FROM reportes WHERE id = ?')
      .bind(id)
      .run();

    return (result.meta.changes || 0) > 0;
  }

  // ==================== USUARIOS ====================

  async getUsuarioById(id: number): Promise<Usuario | null> {
    const result = await this.db
      .prepare('SELECT * FROM usuarios WHERE id = ?')
      .bind(id)
      .first<Usuario>();
    return result || null;
  }

  async getUsuarioByCorreo(correo: string): Promise<Usuario | null> {
    const result = await this.db
      .prepare('SELECT * FROM usuarios WHERE correo = ?')
      .bind(correo.toLowerCase())
      .first<Usuario>();
    return result || null;
  }

  // ==================== RECLAMOS ====================

  async createReclamo(data: {
    reporte_id: number;
    usuario_id: number;
    evidencia_privada?: string;
  }): Promise<number> {
    const result = await this.db
      .prepare(
        `
      INSERT INTO reclamos (reporte_id, usuario_id, evidencia_privada)
      VALUES (?, ?, ?)
    `
      )
      .bind(data.reporte_id, data.usuario_id, data.evidencia_privada || null)
      .run();

    if (!result.meta.last_row_id) {
      throw new Error('Failed to create reclamo');
    }

    return result.meta.last_row_id as number;
  }

  async getReclamos(filters?: {
    reporte_id?: number;
    usuario_id?: number;
    estado?: string;
  }): Promise<ReclamoConRelaciones[]> {
    const conditions: string[] = ['1=1'];
    const params: (string | number)[] = [];

    if (filters?.reporte_id) {
      conditions.push('rec.reporte_id = ?');
      params.push(filters.reporte_id);
    }

    if (filters?.usuario_id) {
      conditions.push('rec.usuario_id = ?');
      params.push(filters.usuario_id);
    }

    if (filters?.estado) {
      conditions.push('rec.estado = ?');
      params.push(filters.estado);
    }

    const whereClause = conditions.join(' AND ');

    const { results } = await this.db
      .prepare(
        `
      SELECT 
        rec.*,
        u.nombre as usuario_nombre,
        u.correo as usuario_correo,
        r.titulo as reporte_titulo,
        r.tipo as reporte_tipo
      FROM reclamos rec
      JOIN usuarios u ON rec.usuario_id = u.id
      JOIN reportes r ON rec.reporte_id = r.id
      WHERE ${whereClause}
      ORDER BY rec.fecha_creacion DESC
    `
      )
      .bind(...params)
      .all<ReclamoConRelaciones>();

    return results || [];
  }

  // ==================== ESTADÍSTICAS ====================

  async getStats() {
    const [
      totalReportes,
      reportesPerdidos,
      reportesEncontrados,
      reportesActivos,
      reportesResueltos,
      reportesPorCategoria,
      reportesRecientes,
    ] = await Promise.all([
      this.db
        .prepare('SELECT COUNT(*) as total FROM reportes')
        .first<{ total: number }>(),
      this.db
        .prepare("SELECT COUNT(*) as total FROM reportes WHERE tipo = 'PERDIDO'")
        .first<{ total: number }>(),
      this.db
        .prepare(
          "SELECT COUNT(*) as total FROM reportes WHERE tipo = 'ENCONTRADO'"
        )
        .first<{ total: number }>(),
      this.db
        .prepare("SELECT COUNT(*) as total FROM reportes WHERE estado = 'ACTIVO'")
        .first<{ total: number }>(),
      this.db
        .prepare("SELECT COUNT(*) as total FROM reportes WHERE estado = 'RESUELTO'")
        .first<{ total: number }>(),
      this.db
        .prepare(
          `
        SELECT 
          c.id as categoria_id,
          c.nombre as categoria_nombre,
          c.icono as categoria_icono,
          COUNT(r.id) as total
        FROM categorias c
        LEFT JOIN reportes r ON r.categoria_id = c.id
        GROUP BY c.id, c.nombre, c.icono
        ORDER BY total DESC
      `
        )
        .all<{
          categoria_id: number;
          categoria_nombre: string;
          categoria_icono: string;
          total: number;
        }>(),
      this.db
        .prepare(
          `
        SELECT 
          fecha_objeto as fecha,
          COUNT(*) as total
        FROM reportes
        WHERE fecha_objeto >= date('now', '-30 days')
        GROUP BY fecha_objeto
        ORDER BY fecha_objeto DESC
        LIMIT 30
      `
        )
        .all<{ fecha: string; total: number }>(),
    ]);

    return {
      total_reportes: totalReportes?.total || 0,
      reportes_perdidos: reportesPerdidos?.total || 0,
      reportes_encontrados: reportesEncontrados?.total || 0,
      reportes_activos: reportesActivos?.total || 0,
      reportes_resueltos: reportesResueltos?.total || 0,
      reportes_por_categoria: reportesPorCategoria.results || [],
      reportes_recientes: reportesRecientes.results || [],
    };
  }
}
