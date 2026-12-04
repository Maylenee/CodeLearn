// EdgeOne Makers Agent — generator & (cache) kuis CodeLearn.
// Route: agents/quiz/index.js -> /quiz
//   GET  /quiz?slug=<track>
//        -> baca detail track (track, lessons, exercises, quizzes, references)
//           dari cloud-function /api/learn (yang punya akses DB/TURSO).
//           Bila kuis track masih sedikit, generate lewat LLM (AI Gateway),
//           lalu TULIS ke DB lewat POST /api/learn/quizzes (cache, hemat token).
//           Kembalikan detail (dari DB) sehingga page "ambil dari database".
//   Catatan: agent ini TIDAK memakai @libsql/client langsung — semua akses DB
//   lewat cloud-function (agent env Makers hanya injeksi AI_GATEWAY_*, bukan TURSO_*).
//
// Kapabilitas diinjeksi lewat `context`:
//   - context.request.method / .url / .body
//   - context.env  : AI_GATEWAY_*, (opsional) SITE_URL / QUIZ_ORIGIN

const DEFAULT_MODEL = "@makers/deepseek-v4-flash";
const DEFAULT_GATEWAY = "https://ai-gateway.edgeone.link/v1";
const MIN_QUIZZES = 5; // di bawah ini, generate & cache lewat LLM
const GEN_QUIZZES = 8; // jumlah yang digenerate tiap kali

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=UTF-8", ...corsHeaders() },
  });

function originOf(context) {
  if (context.env?.SITE_URL) return context.env.SITE_URL.replace(/\/$/, "");
  if (context.env?.QUIZ_ORIGIN) return context.env.QUIZ_ORIGIN.replace(/\/$/, "");
  try {
    const u = new URL(context.request?.url || "");
    if (u.origin && u.origin !== "null") return u.origin;
  } catch {
    /* ignore */
  }
  return "";
}

function extractJsonArray(text) {
  if (typeof text !== "string") return [];
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) return [];
  try {
    const arr = JSON.parse(text.slice(start, end + 1));
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

async function describeGatewayError(res) {
  if (res.status === 402) {
    return " (kuota/kredit AI Gateway habis — isi ulang atau gunakan API key lain)";
  }
  try {
    const text = await res.text();
    if (text) return `: ${text.slice(0, 300)}`;
  } catch {
    /* abaikan */
  }
  return "";
}

async function chatCompletion(env, messages) {
  const apiKey = env.AI_GATEWAY_API_KEY;
  if (!apiKey) throw new Error("AI_GATEWAY_API_KEY belum diset");
  const baseURL = (env.AI_GATEWAY_BASE_URL || DEFAULT_GATEWAY).replace(/\/$/, "");
  const model = env.AI_GATEWAY_MODEL || DEFAULT_MODEL;

  const res = await fetch(`${baseURL}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, messages, max_tokens: 2000, temperature: 0.6 }),
  });
  if (!res.ok) throw new Error(`LLM gateway ${res.status}${await describeGatewayError(res)}`);
  const data = await res.json();
  return typeof data.choices?.[0]?.message?.content === "string"
    ? data.choices[0].message.content.trim()
    : "";
}

async function getTrackDetail(origin, slug) {
  const res = await fetch(`${origin}/api/learn?slug=${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(`/api/learn ${res.status}`);
  return res.json();
}

async function generateAndCache(origin, track, env) {
  const topic = `${track.name}${track.tagline ? ` — ${track.tagline}` : ""}`;
  const system = `You are a quiz author for "CodeLearn", an online coding tutorial site.
Generate multiple-choice quiz questions about the given programming topic.
Rules:
- Beginner-friendly, accurate, and unambiguous.
- Exactly 4 options per question.
- answer_index is the 0-based index of the CORRECT option (0..3).
- explanation: 1-2 sentences why the correct answer is right and briefly why the others are wrong.
Output ONLY a JSON array. No markdown, no code fence, no extra text.`;

  const user = `Topic: ${topic}
Generate ${GEN_QUIZZES} multiple-choice questions.
Each item must be exactly:
{"question": string, "options": [string, string, string, string], "answer_index": integer, "explanation": string}
Return ONLY the JSON array.`;

  const text = await chatCompletion(env, [
    { role: "system", content: system },
    { role: "user", content: user },
  ]);

  const arr = extractJsonArray(text);
  const valid = [];
  for (const item of arr) {
    if (!item || typeof item.question !== "string") continue;
    if (!Array.isArray(item.options) || item.options.length !== 4) continue;
    const ans = Number(item.answer_index);
    if (!Number.isInteger(ans) || ans < 0 || ans > 3) continue;
    valid.push({
      question: item.question,
      options: item.options,
      answer_index: ans,
      explanation: typeof item.explanation === "string" ? item.explanation : "",
    });
  }
  if (!valid.length) return;

  const res = await fetch(`${origin}/api/learn/quizzes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trackId: track.id, quizzes: valid }),
  });
  if (!res.ok) throw new Error(`/api/learn/quizzes ${res.status}`);
}

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  if (context.request.method !== "GET") {
    return json({ error: "Method not allowed" }, 405);
  }

  const env = context.env ?? {};
  const origin = originOf(context);
  if (!origin) return json({ error: "Tidak bisa menentukan origin (set SITE_URL)." }, 500);

  const rawUrl = context.request?.url || "";
  const url = rawUrl ? new URL(rawUrl) : new URL("http://localhost/");
  const slug = url.searchParams.get("slug");
  if (!slug) return json({ error: "slug wajib." }, 400);

  try {
    const detail = await getTrackDetail(origin, slug);
    if (!detail || !detail.track) return json({ error: "Track not found" }, 404);

    const existing = detail.quizzes?.length || 0;
    if (existing < MIN_QUIZZES && env.AI_GATEWAY_API_KEY) {
      try {
        await generateAndCache(origin, detail.track, env);
        // Ambil ulang supaya kuis yang baru ditulis ke DB ikut tampil.
        const refreshed = await getTrackDetail(origin, slug);
        return json(refreshed);
      } catch (e) {
        console.warn("[quiz] generate/cache gagal, kembalikan yang ada:", e?.message || e);
        return json(detail);
      }
    }

    return json(detail);
  } catch (err) {
    console.error("[quiz]", err);
    return json({ error: "Internal error" }, 500);
  }
}
