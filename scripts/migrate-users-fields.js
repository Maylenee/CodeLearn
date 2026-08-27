import { createClient } from '../cloud-functions/_shared/turso.js';

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url || !authToken) {
  console.error('Missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN in .env');
  process.exit(1);
}

const db = createClient({ url, authToken });

const alters = [
  'ALTER TABLE users ADD COLUMN nickname TEXT',
  'ALTER TABLE users ADD COLUMN avatar_style TEXT',
  'ALTER TABLE users ADD COLUMN topics_of_interest TEXT',
  'ALTER TABLE users ADD COLUMN league_name TEXT',
  'ALTER TABLE users ADD COLUMN league_tier INTEGER NOT NULL DEFAULT 0',
];

// Index unik terpisah (mengizinkan banyak NULL) — menghindari
// batasan "Cannot add a UNIQUE column" saat ALTER table berisi data.
const uniques = [
  'CREATE UNIQUE INDEX IF NOT EXISTS idx_users_nickname ON users(nickname)',
  'CREATE UNIQUE INDEX IF NOT EXISTS idx_users_league_name ON users(league_name)',
];

async function main() {
  console.log(`Migrating users fields on ${url} ...`);
  for (const stmt of alters) {
    try {
      await db.execute(stmt);
      console.log('OK  ', stmt);
    } catch (err) {
      if (/duplicate column/i.test(err.message)) {
        console.log('SKIP', stmt, '(sudah ada)');
      } else {
        throw err;
      }
    }
  }
  for (const stmt of uniques) {
    try {
      await db.execute(stmt);
      console.log('OK  ', stmt);
    } catch (err) {
      console.error('FAIL', stmt, err.message);
      throw err;
    }
  }
  await db.close();
  console.log('Selesai.');
}

main().catch((err) => {
  console.error(err);
  db.close();
  process.exit(1);
});
