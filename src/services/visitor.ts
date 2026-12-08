import type { Env } from '../types/env';

export async function checkVisitorLimit(request: Request, env: Env, action: string, limit: number): Promise<boolean> {
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip && new URL(request.url).hostname !== 'localhost' && new URL(request.url).hostname !== '127.0.0.1') return false;
  const hour = Math.floor(Date.now() / 3600000);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${action}:${ip || 'local'}:${hour}`));
  const bucket = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  const row = await env.DB.prepare(`INSERT INTO visitor_rate_limits (bucket, count, expires_at) VALUES (?, 1, ?)
    ON CONFLICT(bucket) DO UPDATE SET count = count + 1 WHERE count < ? RETURNING count`)
    .bind(bucket, (hour + 1) * 3600000, limit).first();
  return !!row;
}

export async function createGuest(env: Env): Promise<number> {
  const id = crypto.randomUUID();
  const result = await env.DB.prepare('INSERT INTO usuarios (nombre, correo, password_hash, rol) VALUES (?, ?, ?, ?)')
    .bind('Visitante', `${id}@guest.invalid`, crypto.randomUUID() + crypto.randomUUID(), 'USUARIO').run();
  if (!result.meta.last_row_id) throw new Error('No se pudo crear identidad de visitante');
  return Number(result.meta.last_row_id);
}
