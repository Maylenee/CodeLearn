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

// ---------- Reset password (OTP) ----------
export const OTP_TTL_MS = 10 * 60 * 1000; // masa berlaku OTP
export const TOKEN_TTL_MS = 10 * 60 * 1000; // masa berlaku reset token setelah OTP benar
export const RESEND_COOLDOWN_MS = 60 * 1000;
export const MAX_OTP_ATTEMPTS = 5;

export async function sha256Hex(input) {
  return abToHex(await crypto.subtle.digest('SHA-256', enc.encode(input)));
}

// OTP 6 digit, acak kriptografis tanpa modulo bias yang berarti.
export function randomOtp() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return String(n).padStart(6, '0');
}

export const randomToken = () => abToHex(crypto.getRandomValues(new Uint8Array(24)));

// Hash OTP/token diikat ke email + pepper opsional (env OTP_SECRET).
export const hashSecret = (env, email, value) =>
  sha256Hex(`${env.OTP_SECRET || 'codelearn'}:${email}:${value}`);

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
