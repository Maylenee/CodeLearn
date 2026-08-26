// EdgeOne Cloud Function (Node.js, route-as-a-service).
// GET /api/learn/examples?slug=<track>
//   -> detail track + lessons/exercises/quizzes/references (sama seperti /api/learn)
//      DITAMBAH `sections` (contoh kode nyata per lesson, diekstrak dari content_md)
//      dan `more` (example_code tiap lesson bila ada).
// Semua contoh diambil langsung dari DB supaya progres/isi selalu real.
import { createClient } from '../../../_shared/turso.js';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
  });

// Judul hasil ekstraksi yang terlalu generik tidak dipakai — fallback ke
// judul lesson-nya supaya daftar contoh tetap deskriptif.
const GENERIC_TITLE =
  /^(example|examples|example explained|try it yourself|try it|the .*element|the .*declaration|html home)$/i;

const cleanLabel = (s) =>
  String(s || '')
    .replace(/[`*_]/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

function extractExamples(md) {
  const out = [];
  // Scan berurutan: heading markdown terakhir sebelum fence dipakai sebagai
  // judul contoh; heading di dalam fence tidak ikut terbaca karena ikut
  // termatch oleh regex fence.
  let label = '';
  const re = /^(#{1,6})\s+(.+)$|```(\w*)[^\n]*\n([\s\S]*?)```/gm;
  let m;
  while ((m = re.exec(md || '')) !== null) {
    if (m[1]) {
      label = m[2].trim();
      continue;
    }
    const code = (m[4] || '').trim();
    if (!code) continue;
    const lang = (m[3] || 'html').toLowerCase();
    out.push({ title: label, code, lang });
    label = '';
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
    url: env.TURSO_DATABASE_URL,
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

    // Contoh dikelompokkan per bab (lesson_group) seperti halaman examples
    // w3schools: tiap section = satu bab, tiap item = satu contoh runnable.
    const groups = new Map();
    const seenTitles = new Map();
    for (const l of lessons) {
      const groupName = (l.lesson_group || '').trim() || 'Others';
      if (!groups.has(groupName)) {
        groups.set(groupName, []);
        seenTitles.set(groupName, new Map());
      }
      const bucket = groups.get(groupName);
      const seen = seenTitles.get(groupName);
      const found = extractExamples(l.content_md);
      found.forEach((e, i) => {
        if (bucket.length >= 40) return;
        const clean = cleanLabel(e.title);
        const usable = clean && !GENERIC_TITLE.test(clean) ? clean : '';
        let title =
          usable ||
          (found.length > 1 ? `${l.title} - Example ${i + 1}` : l.title);
        const n = (seen.get(title) || 0) + 1;
        seen.set(title, n);
        if (n > 1) title = `${title} (${n})`;
        bucket.push({
          id: `${l.id}_${i}`,
          lessonSlug: l.slug,
          lessonTitle: l.title,
          title,
          code: e.code,
          lang: e.lang,
        });
      });
    }
    const sections = [...groups.entries()]
      .filter(([, items]) => items.length)
      .map(([title, items]) => ({ title, items }));

    // Contoh tambahan dari kolom example_code tiap lesson (bila ada).
    const more = lessons
      .filter((l) => l.example_code && String(l.example_code).trim())
      .map((l) => ({
        id: `${l.id}_more`,
        title: l.title,
        code: String(l.example_code).trim(),
        lang: 'html',
      }));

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
