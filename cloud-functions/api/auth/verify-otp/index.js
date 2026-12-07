// EdgeOne Cloud Function — POST /api/auth/verify-otp
// Body (JSON): { email, otp }
// OTP benar -> balas { reset_token } (berlaku singkat) untuk dipakai di /api/auth/reset.
import { json, cors, requireDb } from '../_shared.js';
import {
  EMAIL_RE, TOKEN_TTL_MS, MAX_OTP_ATTEMPTS, hashSecret, randomToken, readJson,
} from '../_shared.js';

export const onRequestOptions = () => cors();

export const onRequestPost = async ({ request, env }) => {
  try {
    const body = await readJson(request);
    if (!body) return json({ error: 'Body harus berupa JSON.' }, 400);

    const email = String(body.email || '').trim().toLowerCase();
    const otp = String(body.otp || '').trim();
    if (!EMAIL_RE.test(email)) return json({ error: 'Format email tidak valid.' }, 400);
    if (!/^\d{6}$/.test(otp)) return json({ error: 'Kode OTP harus 6 digit.' }, 400);

    const db = requireDb(env);
    try {
      const { rows } = await db.execute('SELECT * FROM password_resets WHERE email = ?', [email]);
      const row = rows[0];
      const invalid = 'Kode OTP salah atau sudah kedaluwarsa.';
      if (!row || row.token_hash) return json({ error: invalid }, 400);

      if (Date.now() > row.expires_at) {
        await db.execute('DELETE FROM password_resets WHERE email = ?', [email]);
        return json({ error: 'Kode OTP sudah kedaluwarsa. Minta kode baru.' }, 400);
      }
      if (row.attempts >= MAX_OTP_ATTEMPTS) {
        await db.execute('DELETE FROM password_resets WHERE email = ?', [email]);
        return json({ error: 'Terlalu banyak percobaan. Minta kode baru.' }, 429);
      }

      const given = await hashSecret(env, email, otp);
      if (given !== row.otp_hash) {
        await db.execute('UPDATE password_resets SET attempts = attempts + 1 WHERE email = ?', [email]);
        const left = MAX_OTP_ATTEMPTS - row.attempts - 1;
        return json(
          { error: left > 0 ? `Kode OTP salah. Sisa percobaan: ${left}.` : 'Kode OTP salah. Minta kode baru.' },
          400
        );
      }

      const token = randomToken();
      await db.execute(
        'UPDATE password_resets SET token_hash = ?, token_expires_at = ? WHERE email = ?',
        [await hashSecret(env, email, token), Date.now() + TOKEN_TTL_MS, email]
      );
      return json({ ok: true, reset_token: token });
    } finally {
      await db.close();
    }
  } catch (err) {
    if (err.status) return json({ error: err.message }, err.status);
    console.error('[api/auth/verify-otp]', err);
    return json({ error: 'Internal error' }, 500);
  }
};

export const onRequestGet = () => json({ error: 'Method not allowed. Gunakan POST.' }, 405);
