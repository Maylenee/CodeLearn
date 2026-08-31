// /api/dashboard/exam
//
// GET  /api/dashboard/exam?userId=123&mode=skill-test|certification
//      -> { questions, estimatedMinutes, rank, lastResult }
//      (questions are returned WITHOUT the `correct` answers)
//
// POST /api/dashboard/exam
//      body: { userId, mode, answers: [{ questionId, selected: [] }] }
//      -> { score, total, percent, rank }
//
// NOTE: Same Next.js-style `handler(req, res)` shape as
// /api/dashboard/challenges — adapt to Express if that's your stack.
//
// Question bank and results are in-memory placeholders. Swap
// `resultsStore` (and QUESTION_BANKS if you want a bigger/managed bank)
// for real DB-backed storage when wiring this up for real.

const QUESTION_BANKS = {
  "skill-test": [
    {
      id: "q1",
      prompt: "Which of these HTML tags are used to format the text as bold and em-phasized?",
      hint: "More than 1 of the options are correct.",
      options: ["<i> and <b>", "<bold> and <mark>", "<p> and <strong>", "<b> and <em>"],
      correct: ["<b> and <em>"],
    },
    {
      id: "q2",
      prompt: "Which HTML element is used to define the title of a document?",
      options: ["<meta>", "<title>", "<head>", "<h1>"],
      correct: ["<title>"],
    },
    {
      id: "q3",
      prompt: "Which attribute makes an <img> accessible to screen readers?",
      options: ["src", "alt", "title", "longdesc"],
      correct: ["alt"],
    },
  ],
  certification: [
    {
      id: "c1",
      prompt: "What does DOCTYPE declare?",
      options: [
        "The character encoding of the page",
        "The HTML version/standard the page follows",
        "The page's default language",
        "The page's viewport size",
      ],
      correct: ["The HTML version/standard the page follows"],
    },
    {
      id: "c2",
      prompt: "Which elements are valid semantic HTML5 elements?",
      hint: "More than 1 of the options are correct.",
      options: ["<section>", "<div>", "<article>", "<span>"],
      correct: ["<section>", "<article>"],
    },
  ],
};

const RANK_THRESHOLDS = [
  { min: 90, rank: "Professional" },
  { min: 70, rank: "Advanced" },
  { min: 40, rank: "Intermediate" },
  { min: 0, rank: "Beginner" },
];

function computeRank(percent) {
  return RANK_THRESHOLDS.find((t) => percent >= t.min)?.rank || "Beginner";
}

function stripAnswers(question) {
  const { correct, ...rest } = question;
  return rest;
}

// In-memory results store: { [userId]: { [mode]: { score, total, percent, rank, at } } }
// Replace with a real DB table (e.g. user_exam_results) in production.
const resultsStore = new Map();

function getUserResults(userId) {
  if (!userId) return {};
  if (!resultsStore.has(userId)) resultsStore.set(userId, {});
  return resultsStore.get(userId);
}

export default async function handler(req, res) {
  if (req.method === "GET") {
    const { userId, mode } = req.query;
    const bank = mode === "certification" ? "certification" : "skill-test";
    const questions = (QUESTION_BANKS[bank] || []).map(stripAnswers);
    const results = getUserResults(userId);
    const lastResult = results[bank] || null;

    return res.status(200).json({
      questions,
      estimatedMinutes: bank === "certification" ? 60 : 50,
      rank: lastResult?.rank || "Beginner",
      lastResult,
    });
  }

  if (req.method === "POST") {
    const { userId, mode, answers } = req.body || {};
    if (!userId || !Array.isArray(answers)) {
      return res.status(400).json({ error: "userId and answers[] are required" });
    }

    const bank = mode === "certification" ? "certification" : "skill-test";
    const questions = QUESTION_BANKS[bank] || [];

    const score = questions.reduce((acc, q) => {
      const given = answers.find((a) => a.questionId === q.id)?.selected || [];
      const isCorrect =
        given.length === q.correct.length && [...given].sort().every((v, i) => v === [...q.correct].sort()[i]);
      return acc + (isCorrect ? 1 : 0);
    }, 0);

    const total = questions.length || 1;
    const percent = Math.round((score / total) * 100);
    const rank = computeRank(percent);
    const result = { score, total, percent, rank, at: new Date().toISOString() };

    const results = getUserResults(userId);
    results[bank] = result;

    return res.status(200).json(result);
  }

  res.setHeader("Allow", ["GET", "POST"]);
  return res.status(405).json({ error: `Method ${req.method} not allowed` });
}