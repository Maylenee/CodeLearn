// GET  /api/dashboard/exam?userId=123&mode=skill-test|certification&trackId=...
//      -> { questions, estimatedMinutes, rank, lastResult, track }
//      (questions are returned WITHOUT the `correct` answers)
//
// POST /api/dashboard/exam
//      body: { userId, mode, trackId?, answers: [{ questionId, selected: [] }] }
//      -> { score, total, percent, rank, certificate? }
//
// Semua soal berbentuk pilihan ganda satu jawaban (A-E). Untuk mode
// `certification`, sertifikat di-upsert ke tabel `certificates` setelah ujian
// selesai sehingga muncul di /dashboard/certificates.

import { json, requireDb, ulid } from '../_shared.js';

export const onRequestOptions = () => new Response(null, { status: 204 });

const QUESTION_BANKS = {
  'skill-test': [
    {
      id: 's1',
      prompt: 'Tag HTML manakah yang digunakan untuk membuat teks menjadi tebal?',
      options: ['<i>', '<b>', '<u>', '<p>', '<br>'],
      correct: ['<b>'],
    },
    {
      id: 's2',
      prompt: 'Tag manakah yang digunakan untuk membuat paragraf?',
      options: ['<para>', '<pg>', '<p>', '<text>', '<div>'],
      correct: ['<p>'],
    },
    {
      id: 's3',
      prompt: 'Tag manakah yang digunakan untuk membuat daftar berbutir (bullet)?',
      options: ['<ol>', '<ul>', '<li>', '<dl>', '<list>'],
      correct: ['<ul>'],
    },
    {
      id: 's4',
      prompt: 'Bagaimana cara membuat checkbox pada HTML?',
      options: [
        '<input type="check">',
        '<checkbox>',
        '<input type="checkbox">',
        '<check>',
        '<input checkbox>',
      ],
      correct: ['<input type="checkbox">'],
    },
    {
      id: 's5',
      prompt: 'Atribut manakah yang digunakan untuk memberi teks alternatif pada gambar?',
      options: ['title', 'src', 'alt', 'longdesc', 'href'],
      correct: ['alt'],
    },
  ],
  certification: [
    {
      id: 'c1',
      prompt: 'Apa kepanjangan dari HTML?',
      options: [
        'HyperText Markup Language',
        'High Text Markup Language',
        'HyperTabular Markup Language',
        'Home Tool Markup Language',
        'Hyperlink Text Machine Language',
      ],
      correct: ['HyperText Markup Language'],
    },
    {
      id: 'c2',
      prompt: 'Tag manakah yang digunakan untuk membuat heading terbesar?',
      options: ['<head>', '<h6>', '<h1>', '<heading>', '<title>'],
      correct: ['<h1>'],
    },
    {
      id: 'c3',
      prompt: 'Atribut manakah yang menampilkan teks alternatif pada gambar?',
      options: ['src', 'alt', 'title', 'href', 'class'],
      correct: ['alt'],
    },
    {
      id: 'c4',
      prompt: 'Tag manakah yang digunakan untuk membuat hyperlink?',
      options: ['<link>', '<a>', '<href>', '<url>', '<nav>'],
      correct: ['<a>'],
    },
    {
      id: 'c5',
      prompt: 'Tag manakah yang digunakan untuk membuat baris baru?',
      options: ['<lb>', '<newline>', '<br>', '<hr>', '<break>'],
      correct: ['<br>'],
    },
    {
      id: 'c6',
      prompt: 'Tag manakah yang digunakan untuk membuat daftar bernomor?',
      options: ['<ul>', '<ol>', '<li>', '<dl>', '<list>'],
      correct: ['<ol>'],
    },
    {
      id: 'c7',
      prompt: 'Tag manakah yang digunakan untuk menyisipkan gambar?',
      options: ['<image>', '<img>', '<picture>', '<src>', '<figure>'],
      correct: ['<img>'],
    },
    {
      id: 'c8',
      prompt: 'Tag manakah yang digunakan untuk membuat tabel?',
      options: ['<table>', '<tab>', '<grid>', '<tr>', '<td>'],
      correct: ['<table>'],
    },
    {
      id: 'c9',
      prompt: 'Bagaimana cara membuka link di tab baru?',
      options: [
        'target="_blank"',
        'href="_new"',
        'rel="new"',
        'open="new"',
        'target="_self"',
      ],
      correct: ['target="_blank"'],
    },
    {
      id: 'c10',
      prompt: 'Tag manakah yang mendefinisikan judul dokumen HTML?',
      options: ['<meta>', '<head>', '<title>', '<header>', '<h1>'],
      correct: ['<title>'],
    },
  ],
};

const RANK_THRESHOLDS = [
  { min: 90, rank: 'Professional' },
  { min: 70, rank: 'Advanced' },
  { min: 40, rank: 'Intermediate' },
  { min: 0, rank: 'Beginner' },
];

function computeRank(percent) {
  return RANK_THRESHOLDS.find((t) => percent >= t.min)?.rank || 'Beginner';
}

function stripAnswers(question) {
  const rest = { ...question };
  delete rest.correct;
  return rest;
}

function bankFor(mode) {
  return mode === 'certification' ? 'certification' : 'skill-test';
}

async function resolveTrack(db, { trackId, trackSlug } = {}) {
  if (trackId) {
    const { rows } = await db.execute('SELECT id, name, slug FROM tracks WHERE id = ?', [trackId]);
    if (rows[0]) return rows[0];
  }
  if (trackSlug) {
    const { rows } = await db.execute('SELECT id, name, slug FROM tracks WHERE slug = ?', [trackSlug]);
    if (rows[0]) return rows[0];
  }
  return null;
}

async function issueCertificate(db, { userId, trackRef, percent }) {
  let track = await resolveTrack(db, trackRef);
  if (!track) {
    const { rows } = await db.execute(
      'SELECT id, name, slug FROM tracks ORDER BY sort_order LIMIT 1'
    );
    track = rows[0];
  }
  if (!track) return null;

  const { rows: users } = await db.execute(
    'SELECT first_name, last_name, full_name, nickname FROM users WHERE id = ?',
    [userId]
  );
  const user = users[0];
  if (!user) return null;

  const fullName =
    user.nickname ||
    [user.first_name, user.last_name].filter(Boolean).join(' ').trim() ||
    user.full_name ||
    'CodeLearn Learner';
  const certificateText = `Sertifikat ini diberikan kepada ${fullName} karena telah berhasil menyelesaikan ujian sertifikasi ${track.name} dengan nilai ${percent}%.`;
  const issuedAt = new Date().toISOString();

  await db.execute(
    `INSERT INTO certificates
       (id, user_id, track_id, full_name, quiz_score, certificate_text, issued_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, track_id) DO UPDATE SET
       full_name = excluded.full_name,
       quiz_score = excluded.quiz_score,
       certificate_text = excluded.certificate_text,
       issued_at = excluded.issued_at`,
    [ulid(), userId, track.id, fullName, percent, certificateText, issuedAt]
  );

  const { rows } = await db.execute(
    `SELECT id, full_name, quiz_score, certificate_text, issued_at
     FROM certificates
     WHERE user_id = ? AND track_id = ?`,
    [userId, track.id]
  );
  const cert = rows[0];
  if (!cert) return null;

  return {
    id: cert.id,
    trackId: track.id,
    trackName: track.name,
    trackSlug: track.slug,
    fullName: cert.full_name,
    quizScore: Number(cert.quiz_score) || percent,
    certificateText: cert.certificate_text,
    issuedAt: cert.issued_at,
  };
}

// TODO: pindahkan lastResult ke tabel DB agar tidak hilang saat isolate recycle.
const resultsStore = new Map();

function getUserResults(userId) {
  if (!userId) return {};
  if (!resultsStore.has(userId)) resultsStore.set(userId, {});
  return resultsStore.get(userId);
}

export const onRequestGet = async ({ request, env }) => {
  const url = new URL(request.url);
  const userId = url.searchParams.get('userId');
  const mode = url.searchParams.get('mode');
  const trackRef = {
    trackId: url.searchParams.get('trackId'),
    trackSlug: url.searchParams.get('trackSlug'),
  };

  if (!userId) return json({ error: 'userId wajib.' }, 400);

  let db;
  try {
    db = requireDb(env);
  } catch (e) {
    return json({ error: e.message }, e.status || 500);
  }

  try {
    const bank = bankFor(mode);
    const questions = QUESTION_BANKS[bank] || [];
    const results = getUserResults(userId);
    const lastResult = results[bank] || null;

    let track = null;
    if (bank === 'certification') {
      track = await resolveTrack(db, trackRef);
    }

    return json({
      questions: questions.map(stripAnswers),
      estimatedMinutes: bank === 'certification' ? 60 : 50,
      rank: lastResult?.rank || 'Beginner',
      lastResult,
      track: track ? { id: track.id, name: track.name, slug: track.slug } : null,
    });
  } catch (err) {
    console.error('[api/dashboard/exam GET]', err);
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

  const { userId, mode, answers, trackId, trackSlug } = body || {};
  if (!userId || !Array.isArray(answers)) {
    return json({ error: 'userId and answers[] are required' }, 400);
  }

  let db;
  try {
    db = requireDb(env);
  } catch (e) {
    return json({ error: e.message }, e.status || 500);
  }

  try {
    const bank = bankFor(mode);
    const questions = QUESTION_BANKS[bank] || [];
    const trackRef = { trackId, trackSlug };

    const score = questions.reduce((acc, q) => {
      const given = answers.find((a) => a.questionId === q.id)?.selected || [];
      const isCorrect =
        given.length === q.correct.length &&
        [...given].sort().every((v, i) => v === [...q.correct].sort()[i]);
      return acc + (isCorrect ? 1 : 0);
    }, 0);

    const total = questions.length || 1;
    const percent = Math.round((score / total) * 100);
    const rank = computeRank(percent);
    const result = { score, total, percent, rank, at: new Date().toISOString() };

    let certificate = null;
    if (bank === 'certification') {
      try {
        certificate = await issueCertificate(db, { userId, trackRef, percent });
      } catch (err) {
        console.error('[api/dashboard/exam] issueCertificate', err);
      }
    }

    const results = getUserResults(userId);
    results[bank] = result;

    return json({ ...result, certificate });
  } catch (err) {
    console.error('[api/dashboard/exam POST]', err);
    return json({ error: 'Internal error' }, 500);
  } finally {
    await db.close();
  }
};
