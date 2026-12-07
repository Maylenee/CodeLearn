// EdgeOne Cloud Function — POST /api/auth/reset
// Body (JSON): { email, reset_token, password }
// reset_token didapat dari /api/auth/verify-otp. Sekali pakai.
import { json, cors, requireDb } from '../_shared.js';
import { EMAIL_RE, encodePassword, hashSecret, readJson } from '../_shared.js';

export const onRequestOptions = () => cors();

export const onRequestPost = async ({ request, env }) => {
  try {
    const body = await readJson(request);
    if (!body) return json({ error: 'Body harus berupa JSON.' }, 400);

    const email = String(body.email || '').trim().toLowerCase();
    const token = String(body.reset_token || '');
    const password = String(body.password || '');
    if (!EMAIL_RE.test(email)) return json({ error: 'Format email tidak valid.' }, 400);
    if (!token) return json({ error: 'Token reset tidak ada.' }, 400);
    if (password.length < 6) return json({ error: 'Password minimal 6 karakter.' }, 400);

    const db = requireDb(env);
    try {
      const { rows } = await db.execute('SELECT * FROM password_resets WHERE email = ?', [email]);
      const row = rows[0];
      const expired = 'Sesi reset sudah habis. Ulangi dari awal.';
      if (!row || !row.token_hash) return json({ error: expired }, 400);
      if (Date.now() > row.token_expires_at) {
        await db.execute('DELETE FROM password_resets WHERE email = ?', [email]);
        return json({ error: expired }, 400);
      }
      if ((await hashSecret(env, email, token)) !== row.token_hash) {
        return json({ error: expired }, 400);
      }

      const passwordHash = await encodePassword(password);
      const upd = await db.execute(
        "UPDATE users SET password_hash = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE email = ?",
        [passwordHash, email]
      );
      await db.execute('DELETE FROM password_resets WHERE email = ?', [email]);
      if (!upd.rowsAffected) return json({ error: expired }, 400);

      return json({ ok: true });
    } finally {
      await db.close();
    }
  } catch (err) {
    if (err.status) return json({ error: err.message }, err.status);
    console.error('[api/auth/reset]', err);
    return json({ error: 'Internal error' }, 500);
  }
};

export const onRequestGet = () => json({ error: 'Method not allowed. Gunakan POST.' }, 405);
