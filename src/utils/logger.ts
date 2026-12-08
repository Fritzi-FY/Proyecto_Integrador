/**
 * Utilidades de logging estructurado para observabilidad
 */

import type { Env } from '../types/env';

export interface LogContext {
  environment: string;
  method: string;
  path: string;
  statusCode?: number;
  duration?: number;
  error?: string;
  userId?: number;
  [key: string]: any;
}

/**
 * Logger estructurado
 */
export class Logger {
  constructor(private env: Env) {}

  /**
   * Determina si debe loggear según el nivel configurado
   */
  private shouldLog(level: 'debug' | 'info' | 'warn' | 'error'): boolean {
    const configuredLevel = this.env.LOG_LEVEL;
    const levels = ['debug', 'info', 'warn', 'error'];
    const configuredIndex = levels.indexOf(configuredLevel);
    const requestedIndex = levels.indexOf(level);
    return requestedIndex >= configuredIndex;
  }

  /**
   * Sanitiza datos sensibles
   */
  private sanitize(data: any): any {
    if (typeof data !== 'object' || data === null) {
      return data;
    }

    const sanitized = { ...data };
    const sensitiveKeys = [
      'password',
      'secret',
      'token',
      'cookie',
      'authorization',
      'turnstile_token',
      'evidencia_privada',
    ];

    for (const key of Object.keys(sanitized)) {
      if (sensitiveKeys.some((s) => key.toLowerCase().includes(s))) {
        sanitized[key] = '[REDACTED]';
      }
    }

    return sanitized;
  }

  /**
   * Log de debug
   */
  debug(message: string, context?: Partial<LogContext>): void {
    if (!this.shouldLog('debug')) return;

    console.log(
      JSON.stringify({
        level: 'DEBUG',
        message,
        timestamp: new Date().toISOString(),
        environment: this.env.ENVIRONMENT,
        ...this.sanitize(context || {}),
      })
    );
  }

  /**
   * Log de info
   */
  info(message: string, context?: Partial<LogContext>): void {
    if (!this.shouldLog('info')) return;

    console.log(
      JSON.stringify({
        level: 'INFO',
        message,
        timestamp: new Date().toISOString(),
        environment: this.env.ENVIRONMENT,
        ...this.sanitize(context || {}),
      })
    );
  }

  /**
   * Log de warning
   */
  warn(message: string, context?: Partial<LogContext>): void {
    if (!this.shouldLog('warn')) return;

    console.warn(
      JSON.stringify({
        level: 'WARN',
        message,
        timestamp: new Date().toISOString(),
        environment: this.env.ENVIRONMENT,
        ...this.sanitize(context || {}),
      })
    );
  }

  /**
   * Log de error
   */
  error(message: string, error?: Error, context?: Partial<LogContext>): void {
    if (!this.shouldLog('error')) return;

    console.error(
      JSON.stringify({
        level: 'ERROR',
        message,
        timestamp: new Date().toISOString(),
        environment: this.env.ENVIRONMENT,
        error: error?.message,
        stack: error?.stack,
        ...this.sanitize(context || {}),
      })
    );
  }

  /**
   * Log de request HTTP completo
   */
  logRequest(
    method: string,
    path: string,
    statusCode: number,
    duration: number,
    context?: Partial<LogContext>
  ): void {
    const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';

    const logData = {
      level: level.toUpperCase(),
      message: `${method} ${path} ${statusCode}`,
      timestamp: new Date().toISOString(),
      environment: this.env.ENVIRONMENT,
      method,
      path,
      statusCode,
      duration,
      ...this.sanitize(context || {}),
    };

    if (level === 'error') {
      console.error(JSON.stringify(logData));
    } else if (level === 'warn') {
      console.warn(JSON.stringify(logData));
    } else {
      console.log(JSON.stringify(logData));
    }
  }
}

/**
 * Middleware de logging para requests
 */
export function withLogging(
  handler: (request: Request, env: Env, ctx: ExecutionContext) => Promise<Response>
) {
  return async (request: Request, env: Env, ctx: ExecutionContext): Promise<Response> => {
    const logger = new Logger(env);
    const url = new URL(request.url);
    const startTime = Date.now();

    try {
      const response = await handler(request, env, ctx);
      const duration = Date.now() - startTime;

      logger.logRequest(request.method, url.pathname, response.status, duration);

      return response;
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error('Request failed', error as Error, {
        method: request.method,
        path: url.pathname,
        duration,
      });

      // Re-lanzar el error
      throw error;
    }
  };
}
