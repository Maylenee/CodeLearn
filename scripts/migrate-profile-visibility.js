import { createClient } from '../cloud-functions/_shared/turso.js';

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url || !authToken) {
  console.error('Missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN in .env');
  process.exit(1);
}

const db = createClient({ url, authToken });

const alters = [
  'ALTER TABLE users ADD COLUMN show_profile INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE users ADD COLUMN show_certs INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE users ADD COLUMN show_spaces INTEGER NOT NULL DEFAULT 0',
];

async function main() {
  console.log(`Migrating profile visibility fields on ${url} ...`);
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
  await db.close();
  console.log('Selesai.');
}

main().catch((err) => {
  console.error(err);
  db.close();
  process.exit(1);
});
