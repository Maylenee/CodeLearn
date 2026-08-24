// EdgeOne Cloud Function — /api/learn/lesson
// GET  -> detail satu lesson (?slug=<track>&lesson=<lessonSlug>)
// POST -> catat progres (lesson/exercise/quiz) & kembalikan XP + streak REAL
//        (dihitung dari completed_at harian via computeStreak).
import { json, requireDb, ulid, computeStreak, XP_PER } from '../../dashboard/_shared.js';

export const onRequestOptions = () => new Response(null, { status: 204 });

export const onRequestGet = async ({ request, env }) => {
  const url = new URL(request.url);
  const slug = url.searchParams.get('slug');
  const lessonSlug = url.searchParams.get('lesson');
  if (!slug || !lessonSlug) return json({ error: 'slug & lesson wajib.' }, 400);

  let db;
  try {
    db = requireDb(env);
  } catch (e) {
    return json({ error: e.message }, e.status || 500);
  }
  try {
    const { rows: t } = await db.execute(
      'SELECT id, slug, name FROM tracks WHERE slug = ?',
      [slug]
    );
    if (!t.length) return json({ error: 'Track not found' }, 404);
    const { rows: l } = await db.execute(
      `SELECT id, slug, title, lesson_group, content_md, example_code, sort_order
       FROM lessons WHERE track_id = ? AND slug = ?`,
      [t[0].id, lessonSlug]
    );
    if (!l.length) return json({ error: 'Lesson not found' }, 404);
    return json({ lesson: l[0] });
  } catch (err) {
    console.error('[api/learn/lesson GET]', err);
    return json({ error: 'Internal error' }, 500);
  } finally {
    await db.close();
  }
};

export const onRequestPost = async ({ request, env }) => {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Body JSON tidak valid.' }, 400);
  }

  const { userId, trackId, lessonId, kind = 'lesson', status, score } = body || {};
  if (!userId || !trackId || !lessonId)
    return json({ error: 'userId, trackId, lessonId wajib.' }, 400);
  if (!['lesson', 'exercise', 'quiz'].includes(kind))
    return json({ error: 'kind tidak valid.' }, 400);
  if (!['not_started', 'in_progress', 'completed'].includes(status))
    return json({ error: 'status tidak valid.' }, 400);

  let db;
  try {
    db = requireDb(env);
  } catch (e) {
    return json({ error: e.message }, e.status || 500);
  }

  try {
    const { rows: exist } = await db.execute(
      'SELECT status, completed_at FROM progress WHERE user_id = ? AND kind = ? AND lesson_id = ?',
      [userId, kind, lessonId]
    );
    const prev = exist[0];
    const completedAt =
      status === 'completed' ? prev?.completed_at || new Date().toISOString() : null;

    await db.execute(
      `INSERT INTO progress (id, user_id, track_id, lesson_id, kind, status, score, completed_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
       ON CONFLICT(user_id, kind, lesson_id) DO UPDATE SET
         track_id = excluded.track_id,
         status = excluded.status,
         score = excluded.score,
         completed_at = excluded.completed_at,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`,
      [ulid(), userId, trackId, lessonId, kind, status, score ?? null, completedAt]
    );

    // Sinkron user_stats: XP & streak REAL dari distinct completed_at harian.
    const { rows: agg } = await db.execute(
      `SELECT
         COUNT(CASE WHEN kind='lesson'   AND status='completed' THEN 1 END) AS lessons_done,
         COUNT(CASE WHEN kind='exercise' AND status='completed' THEN 1 END) AS exercises_done,
         COUNT(CASE WHEN kind='quiz'     AND status='completed' THEN 1 END) AS quizzes_done
       FROM progress WHERE user_id = ?`,
      [userId]
    );
    const a = agg[0] || {};
    const totalXp =
      Number(a.lessons_done || 0) * XP_PER.lesson +
      Number(a.exercises_done || 0) * XP_PER.exercise +
      Number(a.quizzes_done || 0) * XP_PER.quiz;

    const { rows: dayRows } = await db.execute(
      `SELECT DISTINCT substr(completed_at,1,10) AS day FROM progress
       WHERE user_id = ? AND status='completed' AND completed_at IS NOT NULL`,
      [userId]
    );
    const { current, best } = computeStreak(dayRows.map((d) => d.day));
    const lastActive = dayRows.length ? dayRows.map((d) => d.day).sort().pop() : null;

    await db.execute(
      `INSERT INTO user_stats (user_id, streak_current, streak_best, total_xp, lessons_done, exercises_done, quizzes_done, last_active_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
       ON CONFLICT(user_id) DO UPDATE SET
         streak_current = excluded.streak_current,
         streak_best = excluded.streak_best,
         total_xp = excluded.total_xp,
         lessons_done = excluded.lessons_done,
         exercises_done = excluded.exercises_done,
         quizzes_done = excluded.quizzes_done,
         last_active_at = excluded.last_active_at,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`,
      [
        userId,
        current,
        best,
        totalXp,
        Number(a.lessons_done || 0),
        Number(a.exercises_done || 0),
        Number(a.quizzes_done || 0),
        lastActive,
      ]
    );

    return json({
      ok: true,
      status,
      completedAt,
      stats: { totalXp, streakCurrent: current, streakBest: best },
    });
  } catch (err) {
    console.error('[api/learn/lesson POST]', err);
    return json({ error: 'Internal error' }, 500);
  } finally {
    await db.close();
  }
};
