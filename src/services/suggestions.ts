/**
 * Sistema de sugerencias basado en SQL (sin IA)
 * Encuentra reportes relacionados por categoría, color y palabras clave
 */

import type { D1Database } from '@cloudflare/workers-types';
import type { SugerenciaReporte } from '../types/api';

export class SuggestionsService {
  constructor(private db: D1Database) {}

  /**
   * Encuentra reportes relacionados basándose en:
   * - Misma categoría
   * - Color similar
   * - Palabras clave en común
   * - Rango de fechas cercano
   * - Tipo opuesto (perdido busca encontrado y viceversa)
   */
  async getSugerencias(reporteId: number): Promise<SugerenciaReporte[]> {
    // Obtener el reporte original
    const reporte = await this.db
      .prepare(
        `
      SELECT 
        r.*,
        c.nombre as categoria_nombre,
        c.icono as categoria_icono
      FROM reportes r
      JOIN categorias c ON r.categoria_id = c.id
      WHERE r.id = ?
    `
      )
      .bind(reporteId)
      .first<{
        id: number;
        tipo: 'PERDIDO' | 'ENCONTRADO';
        titulo: string;
        descripcion: string;
        color: string | null;
        lugar: string;
        fecha_objeto: string;
        categoria_id: number;
        categoria_nombre: string;
        categoria_icono: string;
      }>();

    if (!reporte) {
      return [];
    }

    // Tipo opuesto para las sugerencias
    const tipoOpuesto = reporte.tipo === 'PERDIDO' ? 'ENCONTRADO' : 'PERDIDO';

    // Extraer palabras clave del título y descripción
    const palabrasClave = this.extractKeywords(
      `${reporte.titulo} ${reporte.descripcion}`
    );

    // Buscar reportes similares
    const { results } = await this.db
      .prepare(
        `
      SELECT 
        r.id,
        r.tipo,
        r.titulo,
        r.descripcion,
        r.color,
        r.lugar,
        r.fecha_objeto,
        c.nombre as categoria_nombre,
        c.icono as categoria_icono
      FROM reportes r
      JOIN categorias c ON r.categoria_id = c.id
      WHERE r.id != ?
        AND r.tipo = ?
        AND r.estado = 'ACTIVO'
      ORDER BY 
        CASE WHEN r.categoria_id = ? THEN 0 ELSE 1 END,
        r.fecha_creacion DESC
      LIMIT 50
    `
      )
      .bind(reporteId, tipoOpuesto, reporte.categoria_id)
      .all<{
        id: number;
        tipo: 'PERDIDO' | 'ENCONTRADO';
        titulo: string;
        descripcion: string;
        color: string | null;
        lugar: string;
        fecha_objeto: string;
        categoria_nombre: string;
        categoria_icono: string;
      }>();

    if (!results || results.length === 0) {
      return [];
    }

    // Calcular score para cada candidato
    const sugerencias: SugerenciaReporte[] = results
      .map((candidato) => {
        const { score, motivos } = this.calculateSimilarity(
          reporte,
          candidato,
          palabrasClave
        );

        return {
          id: candidato.id,
          tipo: candidato.tipo,
          titulo: candidato.titulo,
          descripcion: candidato.descripcion,
          color: candidato.color,
          lugar: candidato.lugar,
          fecha_objeto: candidato.fecha_objeto,
          categoria_nombre: candidato.categoria_nombre,
          categoria_icono: candidato.categoria_icono,
          score,
          motivos,
        };
      })
      .filter((s) => s.score >= 20) // Score mínimo para ser sugerencia
      .sort((a, b) => b.score - a.score)
      .slice(0, 10); // Top 10

    return sugerencias;
  }

  /**
   * Calcula similitud entre dos reportes
   */
  private calculateSimilarity(
    original: {
      categoria_id: number;
      color: string | null;
      titulo: string;
      descripcion: string;
      fecha_objeto: string;
      lugar: string;
    },
    candidato: {
      categoria_id?: number;
      color: string | null;
      titulo: string;
      descripcion: string;
      fecha_objeto: string;
      lugar: string;
    },
    palabrasClave: string[]
  ): { score: number; motivos: string[] } {
    let score = 0;
    const motivos: string[] = [];

    // Misma categoría: +40 puntos
    if (original.categoria_id === candidato.categoria_id) {
      score += 40;
      motivos.push('Misma categoría');
    }

    // Color coincidente: +20 puntos
    if (
      original.color &&
      candidato.color &&
      this.normalizeText(original.color) === this.normalizeText(candidato.color)
    ) {
      score += 20;
      motivos.push(`Color: ${original.color}`);
    }

    // Palabras clave en común: +5 puntos por palabra
    const candidatoText = this.normalizeText(
      `${candidato.titulo} ${candidato.descripcion}`
    );
    const palabrasEnComun = palabrasClave.filter((palabra) =>
      candidatoText.includes(palabra)
    );

    if (palabrasEnComun.length > 0) {
      const puntosPalabras = Math.min(palabrasEnComun.length * 5, 30);
      score += puntosPalabras;
      motivos.push(
        `${palabrasEnComun.length} palabra${palabrasEnComun.length > 1 ? 's' : ''} en común`
      );
    }

    // Rango de fechas cercano: +10 puntos si diferencia <= 7 días
    const diffDias = this.getDaysDifference(
      original.fecha_objeto,
      candidato.fecha_objeto
    );
    if (diffDias <= 7) {
      score += 10;
      motivos.push('Fechas cercanas');
    }

    // Lugar similar: +10 puntos si contiene palabras en común
    const lugarOriginal = this.normalizeText(original.lugar);
    const lugarCandidato = this.normalizeText(candidato.lugar);
    const palabrasLugarOriginal = lugarOriginal.split(' ');
    const palabrasLugarComun = palabrasLugarOriginal.filter((p) =>
      lugarCandidato.includes(p)
    );

    if (palabrasLugarComun.length > 0) {
      score += 10;
      motivos.push('Lugar similar');
    }

    return { score, motivos };
  }

  /**
   * Extrae palabras clave significativas de un texto
   */
  private extractKeywords(text: string): string[] {
    const normalized = this.normalizeText(text);

    // Palabras comunes a ignorar (stopwords en español)
    const stopwords = new Set([
      'el',
      'la',
      'de',
      'que',
      'y',
      'a',
      'en',
      'un',
      'ser',
      'se',
      'no',
      'haber',
      'por',
      'con',
      'su',
      'para',
      'como',
      'estar',
      'tener',
      'le',
      'lo',
      'todo',
      'pero',
      'más',
      'hacer',
      'o',
      'poder',
      'decir',
      'este',
      'ir',
      'otro',
      'ese',
      'la',
      'si',
      'me',
      'ya',
      'ver',
      'porque',
      'dar',
      'cuando',
      'él',
      'muy',
      'sin',
      'vez',
      'mucho',
      'saber',
      'qué',
      'sobre',
      'mi',
      'alguno',
      'mismo',
      'yo',
      'también',
      'hasta',
      'año',
      'dos',
      'querer',
      'entre',
      'así',
      'primero',
      'desde',
      'grande',
      'eso',
      'ni',
      'nos',
      'llegar',
      'pasar',
      'tiempo',
      'ella',
      'del',
      'al',
      'los',
      'las',
      'una',
      'unos',
      'unas',
    ]);

    const palabras = normalized
      .split(/\s+/)
      .filter((p) => p.length >= 3 && !stopwords.has(p));

    // Eliminar duplicados
    return [...new Set(palabras)];
  }

  /**
   * Normaliza texto: lowercase, sin acentos, sin caracteres especiales
   */
  private normalizeText(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Calcula diferencia en días entre dos fechas YYYY-MM-DD
   */
  private getDaysDifference(date1: string, date2: string): number {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    const diffMs = Math.abs(d1.getTime() - d2.getTime());
    return Math.floor(diffMs / (1000 * 60 * 60 * 24));
  }
}
