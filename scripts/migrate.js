// Terapkan db/schema.sql lalu upgrade kolom tabel users (idempotent, aman dijalankan ulang).
// Pakai: npm run migrate
import { resolve, dirname } from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createClient } from '../cloud-functions/_shared/turso.js';

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
if (!url || !authToken) {
  console.error('Missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN in .env');
  process.exit(1);
}

const db = createClient({ url, authToken });
const schema = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../db/schema.sql'), 'utf8');

// Kolom yang ditambahkan setelah versi awal (dilewati bila sudah ada).
const UPGRADES = [
  'ALTER TABLE users ADD COLUMN nickname TEXT',
  'ALTER TABLE users ADD COLUMN avatar_style TEXT',
  'ALTER TABLE users ADD COLUMN topics_of_interest TEXT',
  'ALTER TABLE users ADD COLUMN league_name TEXT',
  'ALTER TABLE users ADD COLUMN league_tier INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE users ADD COLUMN avatar_items TEXT',
  'ALTER TABLE users ADD COLUMN avatar_equipped TEXT',
  'ALTER TABLE users ADD COLUMN show_profile INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE users ADD COLUMN show_certs INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE users ADD COLUMN show_spaces INTEGER NOT NULL DEFAULT 0',
  // Index unik terpisah supaya banyak NULL tetap boleh.
  'CREATE UNIQUE INDEX IF NOT EXISTS idx_users_nickname ON users(nickname)',
  'CREATE UNIQUE INDEX IF NOT EXISTS idx_users_league_name ON users(league_name)',
];

const splitStatements = (sql) =>
  sql
    .split('\n')
    .map((l) => l.replace(/--.*$/, '').trim())
    .filter(Boolean)
    .join('\n')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

async function main() {
  console.log(`Migrating ${url} ...`);
  for (const stmt of splitStatements(schema)) await db.execute(stmt);
  console.log('Schema applied.');

  for (const stmt of UPGRADES) {
    try {
      await db.execute(stmt);
      console.log('OK  ', stmt);
    } catch (err) {
      if (/duplicate column/i.test(err.message)) console.log('SKIP', stmt);
      else throw err;
    }
  }

  const { rows } = await db.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  );
  console.log('Tables:', rows.map((r) => r.name).join(', '));
  await db.close();
}

main().catch((err) => {
  console.error(err);
  db.close();
  process.exit(1);
});
