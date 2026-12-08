/**
 * Definiciones de tipos para el entorno del Worker
 */

export interface Env {
  // Base de datos D1 (binding DB, una por ambiente)
  DB: D1Database;
  
  // Workers KV para caché
  CACHE: KVNamespace;
  
  // R2 Object Storage para imágenes
  IMAGES: R2Bucket;
  
  // Assets binding para archivos estáticos
  ASSETS: Fetcher;
  
  // Variables de ambiente (definidas en cloudflare.config.ts)
  ENVIRONMENT: 'development' | 'qa' | 'production';
  LOG_LEVEL: 'debug' | 'info' | 'warn';
  
  // Autenticación
  ADMIN_SECRET?: string; // Secreto de admin (obligatorio en qa/prod)
  SESSION_SECRET?: string; // Secreto para firmar cookies de sesión
  ALLOW_TEST_USER?: string; // "true" solo en development local
  
  // Turnstile (configurado por ambiente)
  TURNSTILE_SITE_KEY?: string; // Clave pública del widget
  TURNSTILE_SECRET_KEY?: string; // Clave secreta para Siteverify (solo server-side)
}
