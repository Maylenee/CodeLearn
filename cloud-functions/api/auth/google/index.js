// EdgeOne Cloud Function — POST /api/auth/google
// Body (JSON): { idToken }  (Firebase ID token dari sign-in with Google)
// Verifikasi token via Identity Toolkit REST API (tanpa service account),
// lalu upsert user ke DB dan balas format yang sama dengan /api/auth/login.
import { json, cors, requireDb, ulid } from '../_shared.js';

export const onRequestOptions = () => cors();

export const onRequestPost = async ({ request, env }) => {
  if (request.method === 'OPTIONS') return cors();

  try {
    let body = {};
    try {
      body = await request.json();
    } catch {
      return json({ error: 'Body harus berupa JSON.' }, 400);
    }

    const idToken = String(body.idToken || '');
    if (!idToken) return json({ error: 'idToken wajib dikirim.' }, 400);
    if (!env.FIREBASE_API_KEY) return json({ error: 'FIREBASE_API_KEY belum diset.' }, 500);

    const lookup = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    const payload = await lookup.json().catch(() => ({}));
    if (!lookup.ok || !payload.users?.length) {
      console.error('[api/auth/google] token invalid', lookup.status);
      return json({ error: 'Token Google tidak valid.' }, 401);
    }

    const fu = payload.users[0];
    const email = String(fu.email || '').trim().toLowerCase();
    if (!email) return json({ error: 'Email Google tidak tersedia.' }, 400);

    const fullName = String(fu.displayName || '').replace(/\s+/g, ' ').trim();
    const parts = fullName.split(' ').filter(Boolean);
    const firstName = parts[0] || null;
    const lastName = parts.slice(1).join(' ') || null;
    const fallbackName = email.split('@')[0];
    const photoUrl = fu.photoUrl ? String(fu.photoUrl) : null;

    const db = requireDb(env);
    try {
      const { rows: existing } = await db.execute(
        'SELECT id, email, first_name, last_name, full_name FROM users WHERE email = ?',
        [email]
      );

      let user;
      if (existing.length) {
        user = existing[0];
        await db.execute(
          "UPDATE users SET avatar_url = COALESCE(?, avatar_url), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?",
          [photoUrl, user.id]
        );
      } else {
        const id = `user-${ulid()}`;
        await db.execute(
          'INSERT INTO users (id, email, password_hash, first_name, last_name, full_name, avatar_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [id, email, 'firebase-google', firstName, lastName, fullName || fallbackName, photoUrl]
        );
        await db.execute(
          "INSERT INTO user_stats (user_id, streak_current, streak_best, total_xp, lessons_done, exercises_done, quizzes_done, last_active_at) VALUES (?, 0, 0, 0, 0, 0, 0, ?)",
          [id, new Date().toISOString()]
        );
        user = { id, email, first_name: firstName, last_name: lastName, full_name: fullName || fallbackName };
      }

      return json({
        user: {
          id: user.id,
          email: user.email,
          first_name: user.first_name ?? firstName,
          last_name: user.last_name ?? lastName,
          full_name: user.full_name ?? fullName ?? fallbackName,
        },
      });
    } finally {
      await db.close();
    }
  } catch (err) {
    if (err.status) return json({ error: err.message }, err.status);
    console.error('[api/auth/google]', err);
    return json({ error: 'Internal error' }, 500);
  }
};
