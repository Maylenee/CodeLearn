// Shared helpers for api/auth endpoints (register / login).
export { json, cors, requireDb, ulid } from '../../_shared/http.js';

const enc = new TextEncoder();

const abToHex = (buf) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export async function hashPassword(password, salt) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return abToHex(bits);
}

export async function encodePassword(password) {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const salt = abToHex(saltBytes);
  const hash = await hashPassword(password, salt);
  return `pbkdf2:${salt}:${hash}`;
}

export async function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith('pbkdf2:')) return false;
  const [, salt, expected] = stored.split(':');
  if (!salt || !expected) return false;
  const hash = await hashPassword(password, salt);
  return hash === expected;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;