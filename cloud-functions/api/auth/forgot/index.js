// EdgeOne Cloud Function — POST /api/auth/forgot
// Body (JSON): { email }
// Membuat OTP 6 digit, menyimpannya (hash) di tabel password_resets, lalu mengirimnya ke email.
// Respons selalu sukses untuk email yang tidak terdaftar supaya tidak bisa dipakai menebak akun.
import { json, cors, requireDb } from '../_shared.js';
import {
  EMAIL_RE, OTP_TTL_MS, RESEND_COOLDOWN_MS, randomOtp, hashSecret, readJson,
} from '../_shared.js';
import { sendMail, otpEmail, hasMailer } from '../../../_shared/mailer.js';

export const onRequestOptions = () => cors();

export const onRequestPost = async ({ request, env }) => {
  try {
    const body = await readJson(request);
    if (!body) return json({ error: 'Body harus berupa JSON.' }, 400);

    const email = String(body.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return json({ error: 'Format email tidak valid.' }, 400);

    const isProd = env.NODE_ENV === 'production';
    if (isProd && !hasMailer(env)) {
      console.error('[api/auth/forgot] EMAIL_FROM / BREVO_API_KEY / RESEND_API_KEY belum diset.');
      return json({ error: 'Layanan email belum dikonfigurasi.' }, 500);
    }

    const db = requireDb(env);
    try {
      const generic = json({ ok: true, cooldown: Math.ceil(RESEND_COOLDOWN_MS / 1000) });

      const { rows } = await db.execute(
        'SELECT id, first_name, full_name FROM users WHERE email = ?',
        [email]
      );
      if (!rows.length) return generic;
      const user = rows[0];

      const now = Date.now();
      const { rows: prev } = await db.execute(
        'SELECT last_sent_at FROM password_resets WHERE email = ?',
        [email]
      );
      if (prev.length && now - prev[0].last_sent_at < RESEND_COOLDOWN_MS) return generic;

      const otp = randomOtp();
      const otpHash = await hashSecret(env, email, otp);
      await db.execute(
        `INSERT INTO password_resets (email, otp_hash, attempts, expires_at, last_sent_at, token_hash, token_expires_at)
         VALUES (?, ?, 0, ?, ?, NULL, NULL)
         ON CONFLICT(email) DO UPDATE SET
           otp_hash = excluded.otp_hash, attempts = 0, expires_at = excluded.expires_at,
           last_sent_at = excluded.last_sent_at, token_hash = NULL, token_expires_at = NULL`,
        [email, otpHash, now + OTP_TTL_MS, now]
      );

      if (hasMailer(env)) {
        try {
          const mail = otpEmail({
            name: user.first_name || user.full_name || '',
            otp,
            minutes: OTP_TTL_MS / 60000,
          });
          await sendMail(env, { to: email, ...mail });
        } catch (err) {
          console.error('[api/auth/forgot] gagal kirim email', err);
          await db.execute('DELETE FROM password_resets WHERE email = ?', [email]);
          return json({ error: 'Gagal mengirim email. Coba lagi sebentar lagi.' }, 502);
        }
      } else {
        // Dev lokal tanpa provider email: tampilkan OTP di terminal `edgeone pages dev`.
        const seen = (k) => (env[k] ? 'ada' : 'KOSONG');
        console.log(
          `[api/auth/forgot] (DEV, email belum dikonfigurasi) OTP untuk ${email}: ${otp}\n` +
            `  EMAIL_FROM=${seen('EMAIL_FROM')} BREVO_API_KEY=${seen('BREVO_API_KEY')} ` +
            `GAS_MAIL_URL=${seen('GAS_MAIL_URL')} GAS_MAIL_SECRET=${seen('GAS_MAIL_SECRET')}\n` +
            `  Isi .env lalu restart \`edgeone pages dev\`.`
        );
      }

      return generic;
    } finally {
      await db.close();
    }
  } catch (err) {
    if (err.status) return json({ error: err.message }, err.status);
    console.error('[api/auth/forgot]', err);
    return json({ error: 'Internal error' }, 500);
  }
};

export const onRequestGet = () => json({ error: 'Method not allowed. Gunakan POST.' }, 405);
