import type { Env } from '../types/env';

export interface Session {
  userId: number;
  rol: 'USUARIO' | 'ADMIN';
  createdAt: number;
  expiresAt: number;
}

export class AuthService {
  constructor(private env: Env) {}

  isDevelopmentLocal(): boolean {
    return this.env.ENVIRONMENT === 'development' && this.env.ALLOW_TEST_USER === 'true';
  }

  async verifyAdminSecret(secret: unknown): Promise<boolean> {
    if (typeof secret !== 'string' || !this.env.ADMIN_SECRET || !this.env.SESSION_SECRET) return false;
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', encoder.encode(this.env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(this.env.ADMIN_SECRET));
    return crypto.subtle.verify('HMAC', key, signature, encoder.encode(secret));
  }

  private async createSession(userId: number, rol: Session['rol']): Promise<string> {
    if (!this.env.SESSION_SECRET) throw new Error('SESSION_SECRET no configurado');
    const now = Date.now();
    const payload = btoa(JSON.stringify({ userId, rol, createdAt: now, expiresAt: now + 86400000, nonce: crypto.randomUUID() }));
    const key = await this.key(['sign']);
    const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload)));
    const token = `${payload}.${Array.from(signature, b => b.toString(16).padStart(2, '0')).join('')}`;
    await this.env.DB.prepare('INSERT INTO active_sessions (token_hash, expires_at) VALUES (?, ?)').bind(await this.hash(token), now + 86400000).run();
    return token;
  }

  createAdminSession(): Promise<string> { return this.createSession(3, 'ADMIN'); }
  createUserSession(userId: number): Promise<string> { return this.createSession(userId, 'USUARIO'); }
  async createTestUserSession(): Promise<string | null> {
    return this.isDevelopmentLocal() ? this.createSession(1, 'USUARIO') : null;
  }

  private key(usages: ('sign' | 'verify')[]): Promise<CryptoKey> {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(this.env.SESSION_SECRET!), { name: 'HMAC', hash: 'SHA-256' }, false, usages);
  }

  private async hash(token: string): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  }

  async invalidateSession(token: string): Promise<void> {
    await this.env.DB.prepare('DELETE FROM active_sessions WHERE token_hash = ?').bind(await this.hash(token)).run();
  }

  async validateSession(token: string | null): Promise<Session | null> {
    if (!token || !this.env.SESSION_SECRET) return null;
    const parts = token.split('.');
    if (parts.length !== 2 || !/^[a-f0-9]{64}$/.test(parts[1]!)) return null;
    try {
      const signature = Uint8Array.from(parts[1]!.match(/../g)!, hex => parseInt(hex, 16));
      if (!await crypto.subtle.verify('HMAC', await this.key(['verify']), signature, new TextEncoder().encode(parts[0]))) return null;
      const session = JSON.parse(atob(parts[0]!)) as Session;
      if (!Number.isInteger(session.userId) || !['ADMIN', 'USUARIO'].includes(session.rol) || !Number.isFinite(session.expiresAt) || session.expiresAt <= Date.now()) return null;
      const active = await this.env.DB.prepare('SELECT token_hash FROM active_sessions WHERE token_hash = ? AND expires_at > ?').bind(await this.hash(token), Date.now()).first();
      if (!active) return null;
      return session;
    } catch { return null; }
  }

  extractSessionId(request: Request): string | null {
    const bearer = request.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i);
    return bearer?.[1] ?? this.extractSessionIdFromCookie(request);
  }
  extractSessionIdFromCookie(request: Request): string | null {
    return request.headers.get('Cookie')?.split(';').map(c => c.trim()).find(c => c.startsWith('session='))?.slice(8) || null;
  }
}
