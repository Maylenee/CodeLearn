// EdgeOne Cloud Function (Node.js, route-as-a-service).
// GET /api/learn/examples?slug=<track>
//   -> detail track + lessons/exercises/quizzes/references (sama seperti /api/learn)
//      DITAMBAH `sections` (contoh kode nyata per lesson, diekstrak dari content_md)
//      dan `more` (example_code tiap lesson bila ada).
// Semua contoh diambil langsung dari DB supaya progres/isi selalu real.
import { createClient } from '@libsql/client';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
  });

function extractCodeBlocks(md) {
  const out = [];
  const re = /```(?:\w+)?\s*\n([\s\S]*?)\n```/g;
  let m;
  while ((m = re.exec(md || '')) !== null) {
    const code = m[1].trim();
    if (code) out.push(code);
  }
  return out;
}

export const onRequestGet = async ({ request, env }) => {
  const url = new URL(request.url);
  const slug = url.searchParams.get('slug');
  if (!slug) return json({ error: 'slug wajib.' }, 400);

  if (!env.TURSO_DATABASE_URL || !env.TURSO_AUTH_TOKEN) {
    return json({ error: 'TURSO_DATABASE_URL / TURSO_AUTH_TOKEN belum diset.' }, 500);
  }

  const db = createClient({
    url: String(env.TURSO_DATABASE_URL).replace(/^libsql:\/\//i, 'https://'),
    authToken: env.TURSO_AUTH_TOKEN,
  });

  try {
    const { rows: trackRows } = await db.execute(
      'SELECT id, slug, name, tagline, color, icon_svg FROM tracks WHERE slug = ?',
      [slug]
    );
    if (!trackRows.length) return json({ error: 'Track not found' }, 404);
    const track = trackRows[0];

    const [{ rows: lessons }, { rows: exercises }, { rows: quizzes }, { rows: references }] =
      await Promise.all([
        db.execute(
          'SELECT id, slug, title, lesson_group, content_md, example_code, sort_order FROM lessons WHERE track_id = ? ORDER BY sort_order',
          [track.id]
        ),
        db.execute(
          'SELECT id, slug, title, group_name, prompt_md, starter_code, expected_output, difficulty, sort_order FROM exercises WHERE track_id = ? ORDER BY sort_order',
          [track.id]
        ),
        db.execute(
          'SELECT id, question, options, answer_index, explanation, sort_order FROM quizzes WHERE track_id = ? ORDER BY sort_order',
          [track.id]
        ),
        db.execute(
          'SELECT id, slug, title, content_md, sort_order FROM reference_links WHERE track_id = ? ORDER BY sort_order',
          [track.id]
        ),
      ]);

    // Contoh kode nyata per lesson (dari code block di content_md).
    const sections = lessons
      .map((l) => ({ title: l.title, items: extractCodeBlocks(l.content_md) }))
      .filter((s) => s.items.length);

    // Contoh tambahan dari kolom example_code tiap lesson (bila ada).
    const more = lessons
      .filter((l) => l.example_code && String(l.example_code).trim())
      .map((l) => String(l.example_code).trim());

    const grouped = [];
    for (const ex of exercises) {
      let g = grouped.find((x) => x.name === ex.group_name);
      if (!g) {
        g = { name: ex.group_name, exercises: [] };
        grouped.push(g);
      }
      g.exercises.push(ex);
    }

    return json({
      track,
      lessons,
      exercises: grouped,
      quizzes: quizzes.map(({ options, ...q }) => ({
        ...q,
        options: JSON.parse(options || '[]'),
      })),
      references,
      sections,
      more,
    });
  } catch (err) {
    console.error('[api/learn/examples]', err);
    return json({ error: 'Internal error' }, 500);
  } finally {
    await db.close();
  }
};
