import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';
import { handleApiRequest, handleImageRequest } from '../src/routes/api';
import type { Env } from '../src/types/env';

const sql = new DatabaseSync(':memory:');
sql.exec(readFileSync('migrations/0001_init.sql', 'utf8'));
sql.exec(readFileSync('migrations/0002_visitor_limits.sql', 'utf8'));
sql.exec(readFileSync('migrations/0003_claim_deduplication.sql', 'utf8'));
sql.exec(readFileSync('seeds/development.sql', 'utf8'));

const db = {
  prepare(query: string) {
    const stmt = sql.prepare(query);
    let values: (string | number | null)[] = [];
    return {
      bind(...args: (string | number | null)[]) { values = args; return this; },
      async first<T>() { return (stmt.get(...values) || null) as T | null; },
      async all<T>() { return { results: stmt.all(...values) as T[] }; },
      async run() { const r = stmt.run(...values); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) } }; },
    };
  },
};
const objects = new Map<string, { bytes: Uint8Array; type: string }>();
const r2 = {
  async put(key: string, body: BodyInit, options?: { httpMetadata?: { contentType?: string } }) {
    objects.set(key, { bytes: new Uint8Array(await new Response(body).arrayBuffer()), type: options?.httpMetadata?.contentType || 'application/octet-stream' });
  },
  async get(key: string) {
    const item = objects.get(key); if (!item) return null;
    return { body: new Blob([item.bytes as BlobPart]).stream(), httpEtag: 'test-etag', text: async () => new TextDecoder().decode(item.bytes), writeHttpMetadata(headers: Headers) { headers.set('Content-Type', item.type); } };
  },
  async delete(key: string) { objects.delete(key); },
};
const env = { DB: db, IMAGES: r2, ENVIRONMENT: 'development', LOG_LEVEL: 'debug', ADMIN_SECRET: 'local-admin-test', SESSION_SECRET: 'local-session-secret-for-tests', TURNSTILE_SECRET_KEY: 'test-siteverify-secret' } as unknown as Env;
let port = 0;
const actualFetch = globalThis.fetch;
const usedTokens = new Set<string>();
globalThis.fetch = async (input, init) => {
  if (String(input).startsWith('https://challenges.cloudflare.com/turnstile/v0/siteverify')) {
    const form = init?.body as FormData;
    const token = String(form.get('response'));
    const [action] = token.split(':');
    const valid = ['create_report', 'create_claim', 'upload_image', 'register'].includes(action || '') && !usedTokens.has(token);
    usedTokens.add(token);
    return Response.json({ success: valid, action, hostname: 'localhost' });
  }
  return actualFetch(input, init);
};
const server = createServer(async (req, res) => {
  try {
    const chunks: Buffer[] = []; for await (const chunk of req) chunks.push(Buffer.from(chunk));
    const body = Buffer.concat(chunks);
    const request = new Request(`http://localhost:${port}${req.url}`, { method: req.method, headers: req.headers as HeadersInit, ...(body.length ? { body } : {}) });
    const response = request.url.includes('/images/') && !request.url.includes('/api/')
      ? await handleImageRequest(request, env, {} as ExecutionContext)
      : await handleApiRequest(request, env, {} as ExecutionContext);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) { console.error(error); res.writeHead(500); res.end(); }
});

let tokenCounter = 0;
const token = (action: string) => `${action}:${++tokenCounter}`;
let base = '';
async function post(path: string, data: unknown, cookie?: string) {
  return fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(data) });
}
const reportData = (turnstile_token: string) => ({ tipo: 'ENCONTRADO', categoria_id: 1, titulo: 'Objeto de prueba', descripcion: 'Descripción de prueba', lugar: 'Biblioteca', fecha_objeto: '2026-12-08', turnstile_token });

async function run() {
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Servidor de pruebas no disponible');
  port = address.port; base = `http://localhost:${port}`;
  try {
    let response = await post('/api/reports', reportData(token('create_report')));
    assert.equal(response.status, 200); const first = (await response.json()).data;
    assert.notEqual(first.usuario_id, 1); assert.notEqual(first.usuario_id, 2); assert.notEqual(first.usuario_id, 3);
    console.log('✓ Publicación de visitante sin fotografía');

    const form = new FormData(); form.set('data', JSON.stringify(reportData(token('create_report'))));
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aWQAAAAASUVORK5CYII=', 'base64');
    form.set('image', new File([png], 'foto.png', { type: 'image/png' }));
    response = await fetch(base + '/api/reports', { method: 'POST', body: form });
    assert.equal(response.status, 200); const photo = (await response.json()).data; assert.ok(photo.imagen_key.startsWith('reportes/'));
    response = await fetch(base + '/images/' + photo.imagen_key); assert.equal(response.status, 200); assert.equal(response.headers.get('content-type'), 'image/png'); assert.deepEqual(Buffer.from(await response.arrayBuffer()), png);
    console.log('✓ Publicación de visitante con fotografía y lectura R2');
    await r2.put('reportes/u1/foto-antigua.jpg', new Blob([png]), { httpMetadata: { contentType: 'image/jpeg' } });
    response = await fetch(base + '/images/reportes/u1/foto-antigua.jpg'); assert.equal(response.status, 200);
    response = await fetch(base + '/images/privado/secreto'); assert.equal(response.status, 404);
    console.log('✓ Imágenes antiguas y bloqueo de rutas privadas');

    const reused = token('create_report');
    response = await post('/api/reports', reportData(reused)); assert.equal(response.status, 200);
    response = await post('/api/reports', reportData(reused)); assert.equal(response.status, 403);
    response = await post('/api/reports', { ...reportData(''), usuario_id: 1 }); assert.equal(response.status, 400);
    response = await post('/api/reports', reportData('')); assert.equal(response.status, 403);
    response = await post('/api/reports', reportData(token('create_claim'))); assert.equal(response.status, 403);
    response = await fetch(base + '/api/reports', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://otro.example' }, body: JSON.stringify(reportData(token('create_report'))) }); assert.equal(response.status, 403);
    const upload = new FormData(); upload.set('image', new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'x.png', { type: 'image/png' }));
    response = await fetch(base + '/api/images/upload', { method: 'POST', body: upload }); assert.equal(response.status, 410);
    const invalidImage = new FormData(); invalidImage.set('data', JSON.stringify(reportData(token('create_report')))); invalidImage.set('image', new File(['contenido inválido'], 'x.png', { type: 'image/png' }));
    response = await fetch(base + '/api/reports', { method: 'POST', headers: { 'CF-Connecting-IP': '203.0.113.43' }, body: invalidImage }); assert.equal(response.status, 400);
    const largeImage = new FormData(); largeImage.set('data', JSON.stringify(reportData(token('create_report')))); largeImage.set('image', new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'x.png', { type: 'image/png' }));
    response = await fetch(base + '/api/reports', { method: 'POST', headers: { 'CF-Connecting-IP': '203.0.113.43' }, body: largeImage }); assert.equal(response.status, 400);
    console.log('✓ Turnstile obligatorio, tokens de un solo uso y carga vinculada al reporte');

    response = await post('/api/claims', { reporte_id: first.id, evidencia_privada: 'Correo: visitante@example.test; descripción de propiedad', turnstile_token: token('create_claim') });
    assert.equal(response.status, 200); const claim = (await response.json()).data;
    response = await post('/api/claims', { reporte_id: first.id, evidencia_privada: 'Correo: visitante@example.test; descripción de propiedad', turnstile_token: token('create_claim') }); assert.equal(response.status, 400);
    console.log('✓ Solicitud de recuperación como visitante');

    response = await post('/api/auth/register', { nombre: 'X', correo: 'invalido', password: 'corta', confirm_password: 'otra', turnstile_token: token('register') }); assert.equal(response.status, 400); const fields = (await response.json()).field_errors; assert.ok(fields.nombre && fields.correo && fields.password && fields.confirm_password);
    response = await post('/api/auth/register', { nombre: 'Usuario Prueba', correo: 'usuario@example.test', password: 'contraseña-segura-123', confirm_password: 'contraseña-segura-123', rol: 'ADMIN', turnstile_token: token('register') });
    assert.equal(response.status, 200); assert.equal((await response.clone().json()).data.rol, 'USUARIO');
    const userCookie = response.headers.get('set-cookie')!.split(';')[0]!;
    response = await post('/api/reports', reportData(token('create_report')), userCookie); assert.equal(response.status, 200);
    const ownReport = (await response.json()).data;
    response = await post('/api/claims', { reporte_id: first.id, evidencia_privada: 'Contacto de usuario y detalle del objeto', turnstile_token: token('create_claim') }, userCookie); assert.equal(response.status, 200);
    response = await fetch(`${base}/api/auth/account`, { headers: { cookie: userCookie } }); assert.equal(response.status, 200); const account = (await response.json()).data;
    assert.ok(account.reportes.some((item: { id: number }) => item.id === ownReport.id)); assert.equal(account.reclamos.length, 1);
    response = await fetch(`${base}/api/admin/claims`, { headers: { cookie: userCookie } }); assert.equal(response.status, 401);
    response = await post('/api/auth/register', { nombre: 'Otra Persona', correo: 'otra@example.test', password: 'otra-contraseña-segura', confirm_password: 'otra-contraseña-segura', turnstile_token: token('register') }); assert.equal(response.status, 200);
    const otherCookie = response.headers.get('set-cookie')!.split(';')[0]!;
    response = await fetch(`${base}/api/auth/account`, { headers: { cookie: otherCookie } }); const other = (await response.json()).data;
    assert.equal(other.reportes.length, 0); assert.equal(other.reclamos.length, 0);
    response = await fetch(`${base}/api/reports/${ownReport.id}/status`, { method: 'PATCH', headers: { cookie: otherCookie, 'content-type': 'application/json' }, body: JSON.stringify({ estado: 'RESUELTO' }) }); assert.equal(response.status, 403);
    response = await post('/api/auth/logout', {}, userCookie); assert.equal(response.status, 200);
    response = await post('/api/auth/login', { correo: 'usuario@example.test', password: 'contraseña-segura-123' }); assert.equal(response.status, 200);
    response = await post('/api/auth/register', { nombre: 'Usuario Prueba', correo: 'usuario@example.test', password: 'contraseña-segura-123', confirm_password: 'contraseña-segura-123', turnstile_token: token('register') }); assert.equal(response.status, 409); assert.ok((await response.json()).field_errors.correo);
    console.log('✓ Registro, inicio de sesión, cuenta y permisos de usuario');

    response = await fetch(`${base}/api/reports/${first.id}/status`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ estado: 'RESUELTO' }) }); assert.equal(response.status, 401);
    response = await fetch(`${base}/api/admin/claims`); assert.equal(response.status, 401);
    response = await fetch(`${base}/api/admin/claims/${claim.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ estado: 'APROBADO' }) }); assert.equal(response.status, 401);
    response = await post('/api/auth/login', { secret: 'incorrecto' }); assert.equal(response.status, 401);
    response = await post('/api/auth/login', { correo: 'admin@findit.local', password: 'local-admin-test' }); assert.equal(response.status, 200);
    const cookie = response.headers.get('set-cookie')!.split(';')[0]!;
    response = await fetch(`${base}/api/reports/${first.id}/status`, { method: 'PATCH', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify({ estado: 'RESUELTO' }) }); assert.equal(response.status, 200);
    response = await fetch(`${base}/api/reports/${first.id}`, { method: 'PUT', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify({ titulo: 'Objeto editado' }) }); assert.equal(response.status, 200);
    response = await fetch(`${base}/api/reports/${first.id}`); assert.equal((await response.json()).data.reporte.titulo, 'Objeto editado');
    response = await fetch(`${base}/api/admin/claims`, { headers: { cookie } }); assert.equal(response.status, 200); const claims = (await response.json()).data;
    assert.ok(claims.some((item: { id: number; evidencia: string }) => item.id === claim.id && item.evidencia.includes('visitante@example.test')));
    response = await fetch(`${base}/api/admin/claims/${claim.id}`, { method: 'PATCH', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify({ estado: 'APROBADO' }) }); assert.equal(response.status, 200);
    response = await post('/api/auth/logout', {}, cookie); assert.equal(response.status, 200);
    response = await fetch(`${base}/api/admin/claims`, { headers: { cookie } }); assert.equal(response.status, 401);
    console.log('✓ Login, cambios administrativos y rechazo sin autorización');
    for (let i = 0; i < 11; i++) {
      response = await fetch(base + '/api/reports', { method: 'POST', headers: { 'content-type': 'application/json', 'CF-Connecting-IP': '203.0.113.42' }, body: JSON.stringify(reportData('')) });
      assert.equal(response.status, i < 10 ? 403 : 429);
    }
    console.log('✓ Límite de solicitudes por visitante');
  } finally { await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())); sql.close(); globalThis.fetch = actualFetch; }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
