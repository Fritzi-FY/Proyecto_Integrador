/**
 * Utilidades para Cloudflare Turnstile
 * Validación de tokens mediante Siteverify
 */

import type { Env } from '../types/env';

interface TurnstileVerifyResponse {
  success: boolean;
  'error-codes'?: string[];
  challenge_ts?: string;
  hostname?: string;
  action?: string;
}

/**
 * Verifica un token de Turnstile mediante Siteverify
 */
export async function verifyTurnstileToken(
  token: string,
  env: Env,
  expectedAction?: string,
  expectedHostname?: string
): Promise<{ success: boolean; error?: string }> {
  const secretKey = env.TURNSTILE_SECRET_KEY;

  if (!secretKey || !token || token.length > 2048) {
    console.error('TURNSTILE_SECRET_KEY no está configurado');
    return { success: false, error: 'Configuración de Turnstile incompleta' };
  }

  // Preparar payload para Siteverify
  const formData = new FormData();
  formData.append('secret', secretKey);
  formData.append('response', token);

  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      console.error('Siteverify request failed:', response.status);
      return { success: false, error: 'Error al verificar token' };
    }

    const data = (await response.json()) as TurnstileVerifyResponse;

    if (!data.success) {
      console.warn('Turnstile verification failed:', data['error-codes']);
      return { success: false, error: 'Token inválido o expirado' };
    }

    // Verificar hostname (solo en ambientes remotos)
    if (expectedHostname) {
      const configured: Record<string, string> = {
        development: 'findit-ai-dev.fritz-flores-27.workers.dev',
        qa: 'findit-ai-qa.fritz-flores-27.workers.dev',
        production: 'findit-ai-prod.fritz-flores-27.workers.dev',
      };
      const local = env.ENVIRONMENT === 'development' && ['localhost', '127.0.0.1'].includes(expectedHostname);
      if ((!local && expectedHostname !== configured[env.ENVIRONMENT]) || data.hostname !== expectedHostname) {
        console.warn(
          `Hostname mismatch: expected ${expectedHostname}, got ${data.hostname}`
        );
        return { success: false, error: 'Hostname inválido' };
      }
    }

    // Verificar acción esperada si se proporciona
    if (expectedAction && data.action !== expectedAction) {
      console.warn(`Action mismatch: expected ${expectedAction}, got ${data.action}`);
      return { success: false, error: 'Acción inválida' };
    }

    return { success: true };
  } catch (error) {
    console.error('Turnstile verification error:', error);
    return { success: false, error: 'Error al verificar token' };
  }
}

