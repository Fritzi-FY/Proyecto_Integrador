const iterations = 600000;
const encoder = new TextEncoder();

function hex(bytes: Uint8Array): string { return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join(''); }
async function derive(password: string, salt: Uint8Array, rounds: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, key, 256));
}
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2-sha256$${iterations}$${hex(salt)}$${hex(await derive(password, salt, iterations))}`;
}
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, rawRounds, salt, expected] = stored.split('$');
  const rounds = Number(rawRounds);
  if (algorithm !== 'pbkdf2-sha256' || rounds !== iterations || !salt || !/^[0-9a-f]{32}$/.test(salt) || !expected || !/^[0-9a-f]{64}$/.test(expected)) return false;
  const bytes = Uint8Array.from(salt.match(/../g)!, x => parseInt(x, 16));
  const actual = hex(await derive(password, bytes, rounds));
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}
