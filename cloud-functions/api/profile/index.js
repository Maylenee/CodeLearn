// GET /api/profile?nickname=... -> profil publik (hanya bila show_profile = 1).
import { json, requireDb, displayName, currentWeekRange } from '../dashboard/_shared.js';

const XP = `(CASE kind WHEN 'lesson' THEN 10 WHEN 'exercise' THEN 15 WHEN 'quiz' THEN 20 ELSE 0 END)`;

export const onRequestOptions = () => new Response(null, { status: 204 });

export const onRequestGet = async ({ request, env }) => {
  const nickname = String(new URL(request.url).searchParams.get('nickname') || '').trim().toLowerCase();
  if (!nickname) return json({ error: 'nickname wajib.' }, 400);

  let db;
  try {
    db = requireDb(env);
  } catch (e) {
    return json({ error: e.message }, e.status || 500);
  }

  try {
    const { rows } = await db.execute(
      `SELECT u.id, u.first_name, u.last_name, u.full_name, u.nickname, u.avatar_style,
              u.avatar_url, u.show_profile, u.show_certs, u.league_tier,
              s.total_xp, s.streak_current, s.lessons_done, s.exercises_done, s.quizzes_done,
              u.created_at
       FROM users u
       LEFT JOIN user_stats s ON s.user_id = u.id
       WHERE lower(u.nickname) = ?`,
      [nickname]
    );
    if (!rows.length) return json({ error: 'Profil tidak ditemukan.' }, 404);
    const u = rows[0];
    if (!Number(u.show_profile || 0)) {
      return json({ error: 'Profil ini disembunyikan oleh pemiliknya.' }, 404);
    }

    const base = {
      id: u.id,
      nickname: u.nickname,
      avatarStyle: u.avatar_style || 'cat',
      avatarUrl: u.avatar_url || null,
      displayName: displayName(u),
      firstName: u.first_name,
      lastName: u.last_name,
      totalXp: Number(u.total_xp) || 0,
      streakCurrent: Number(u.streak_current) || 0,
      lessonsDone: Number(u.lessons_done) || 0,
      exercisesDone: Number(u.exercises_done) || 0,
      quizzesDone: Number(u.quizzes_done) || 0,
      leagueTier: Number(u.league_tier) || 0,
      joinedAt: u.created_at || null,
      showCerts: !!Number(u.show_certs || 0),
    };

    if (base.showCerts) {
      const { rows: certs } = await db.execute(
        `SELECT c.track_id, c.full_name, c.quiz_score, c.issued_at,
                t.name AS trackName, t.slug AS trackSlug, t.color
         FROM certificates c
         LEFT JOIN tracks t ON t.id = c.track_id
         WHERE c.user_id = ?
         ORDER BY c.issued_at DESC`,
        [u.id]
      );
      base.certificates = certs.map((c) => ({
        trackName: c.trackName,
        trackSlug: c.trackSlug,
        fullName: c.full_name,
        quizScore: c.quiz_score,
        issuedAt: c.issued_at,
        color: c.color,
      }));
    }

    // Peringkat liga minggu ini (real, dihitung dari progres).
    const { start, end } = currentWeekRange();
    const { rows: me } = await db.execute(
      `SELECT COALESCE(SUM(CASE WHEN status='completed'
        AND substr(completed_at,1,10) BETWEEN ? AND ? THEN ${XP} ELSE 0 END), 0) AS wxp
       FROM progress WHERE user_id = ?`,
      [start, end, u.id]
    );
    const myWxp = Number(me[0]?.wxp) || 0;
    const { rows: better } = await db.execute(
      `SELECT COUNT(*) AS c FROM (
         SELECT COALESCE(SUM(CASE WHEN p.status='completed'
           AND substr(p.completed_at,1,10) BETWEEN ? AND ? THEN ${XP} ELSE 0 END), 0) AS wxp
         FROM progress p WHERE p.user_id = ?
         GROUP BY p.user_id HAVING wxp > ?
       ) t`,
      [start, end, u.id, myWxp]
    );
    base.leagueRank = Number(better[0]?.c || 0) + 1;

    return json({ user: base });
  } catch (err) {
    console.error('[api/profile]', err);
    return json({ error: 'Internal error' }, 500);
  } finally {
    await db.close();
  }
};
