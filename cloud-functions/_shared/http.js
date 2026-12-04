// Helper HTTP & DB yang dipakai bersama oleh semua cloud-function (auth, dashboard, dst).
import { createClient } from './turso.js';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=UTF-8', ...CORS },
  });

export const cors = () => new Response(null, { status: 204, headers: CORS });

export const requireDb = (env) => {
  if (!env.TURSO_DATABASE_URL || !env.TURSO_AUTH_TOKEN) {
    throw Object.assign(new Error('TURSO_DATABASE_URL / TURSO_AUTH_TOKEN belum diset.'), { status: 500 });
  }
  return createClient({ url: env.TURSO_DATABASE_URL, authToken: env.TURSO_AUTH_TOKEN });
};

export const ulid = () =>
  `${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 10)}`;
