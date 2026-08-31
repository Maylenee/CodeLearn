// GET  /api/dashboard/exam?userId=123&mode=skill-test|certification
//      -> { questions, estimatedMinutes, rank, lastResult }
//      (questions are returned WITHOUT the `correct` answers)
//
// POST /api/dashboard/exam
//      body: { userId, mode, answers: [{ questionId, selected: [] }] }
//      -> { score, total, percent, rank }
//
// Cloudflare Pages Functions handlers (same shape as /api/dashboard.js).
//
// Question bank is still an in-memory placeholder — fine, since it's
// static data. Results, however, are NOT persisted to a database yet:
// `resultsStore` is a module-level Map, which only survives for the
// lifetime of a single Worker isolate. On Cloudflare that isolate can be
// recycled or spread across edge locations at any time, so a user's
// exam result can "disappear" between requests. Swap `resultsStore` for
// a real DB table (e.g. `exam_results`) via `requireDb(env)` before
// relying on this in production — see the TODO markers below.

import { json, requireDb } from '../_shared.js';

export const onRequestOptions = () => new Response(null, { status: 204 });

const QUESTION_BANKS = {
  'skill-test': [
    {
      id: 'q1',
      prompt: 'Which of these HTML tags are used to format the text as bold and em-phasized?',
      hint: 'More than 1 of the options are correct.',
      options: ['<i> and <b>', '<bold> and <mark>', '<p> and <strong>', '<b> and <em>'],
      correct: ['<b> and <em>'],
    },
    {
      id: 'q2',
      prompt: 'Which HTML element is used to define the title of a document?',
      options: ['<meta>', '<title>', '<head>', '<h1>'],
      correct: ['<title>'],
    },
    {
      id: 'q3',
      prompt: 'Which attribute makes an <img> accessible to screen readers?',
      options: ['src', 'alt', 'title', 'longdesc'],
      correct: ['alt'],
    },
  ],
  certification: [
    {
      id: 'c1',
      prompt: 'What does DOCTYPE declare?',
      options: [
        "The character encoding of the page",
        'The HTML version/standard the page follows',
        "The page's default language",
        "The page's viewport size",
      ],
      correct: ['The HTML version/standard the page follows'],
    },
    {
      id: 'c2',
      prompt: 'Which elements are valid semantic HTML5 elements?',
      hint: 'More than 1 of the options are correct.',
      options: ['<section>', '<div>', '<article>', '<span>'],
      correct: ['<section>', '<article>'],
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
  const { correct, ...rest } = question;
  return rest;
}

function bankFor(mode) {
  return mode === 'certification' ? 'certification' : 'skill-test';
}

// TODO: replace with a real DB-backed lookup, e.g.:
//   const { rows } = await db.execute(
//     'SELECT * FROM exam_results WHERE user_id = ? AND mode = ?',
//     [userId, mode]
//   );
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

  if (!userId) return json({ error: 'userId wajib.' }, 400);

  // requireDb isn't strictly needed for this in-memory version yet, but
  // kept here (mirroring dashboard.js) so wiring in real persistence
  // later is a drop-in change rather than a rewrite.
  try {
    requireDb(env);
  } catch (e) {
    return json({ error: e.message }, e.status || 500);
  }

  const bank = bankFor(mode);
  const questions = (QUESTION_BANKS[bank] || []).map(stripAnswers);
  const results = getUserResults(userId);
  const lastResult = results[bank] || null;

  return json({
    questions,
    estimatedMinutes: bank === 'certification' ? 60 : 50,
    rank: lastResult?.rank || 'Beginner',
    lastResult,
  });
};

export const onRequestPost = async ({ request, env }) => {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Body JSON tidak valid.' }, 400);
  }

  const { userId, mode, answers } = body || {};
  if (!userId || !Array.isArray(answers)) {
    return json({ error: 'userId and answers[] are required' }, 400);
  }

  try {
    requireDb(env);
  } catch (e) {
    return json({ error: e.message }, e.status || 500);
  }

  const bank = bankFor(mode);
  const questions = QUESTION_BANKS[bank] || [];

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

  // TODO: persist with db.execute(...) instead of an in-memory Map.
  const results = getUserResults(userId);
  results[bank] = result;

  return json(result);
};