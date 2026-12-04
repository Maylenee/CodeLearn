// Hapus SEMUA tabel di database Turso (data lama hilang permanen).
// Pakai: npm run db:reset   (menjalankan reset -> migrate -> seed berurutan)
// Skrip ini menolak jalan tanpa flag --yes supaya tidak terhapus tidak sengaja.
import { createClient } from '../cloud-functions/_shared/turso.js';

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
if (!url || !authToken) {
  console.error('Missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN in .env');
  process.exit(1);
}
if (!process.argv.includes('--yes')) {
  console.error(`Ini akan MENGHAPUS semua tabel di ${url}.\nJalankan ulang dengan --yes bila yakin.`);
  process.exit(1);
}

const db = createClient({ url, authToken });

async function main() {
  const list = async () =>
    (await db.execute(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_litestream%' AND name NOT LIKE 'libsql_%'"
    )).rows.map((r) => r.name);

  let tables = await list();
  console.log(`Menghapus ${tables.length} tabel di ${url} ...`);

  // Tabel anak bisa menahan tabel induk (foreign key); ulangi sampai kosong.
  for (let pass = 0; pass < 6 && tables.length; pass++) {
    for (const t of tables) {
      try {
        await db.execute(`DROP TABLE IF EXISTS "${t}"`);
        console.log('DROP', t);
      } catch {
        /* dicoba lagi di putaran berikutnya */
      }
    }
    tables = await list();
  }

  if (tables.length) throw new Error(`Masih tersisa: ${tables.join(', ')}`);
  console.log('Database kosong.');
  await db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
