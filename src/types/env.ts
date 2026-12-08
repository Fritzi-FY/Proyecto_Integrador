/**
 * Definiciones de tipos para el entorno del Worker
 */

export interface Env {
  // Base de datos D1 (binding DB, una por ambiente)
  DB: D1Database;
  
  // Assets binding para archivos estáticos
  ASSETS: Fetcher;
  
  // Variables de ambiente (definidas en cloudflare.config.ts)
  ENVIRONMENT: 'development' | 'qa' | 'production';
  LOG_LEVEL: 'debug' | 'info' | 'warn';
}
