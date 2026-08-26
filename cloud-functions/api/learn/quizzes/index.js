// EdgeOne Cloud Function — simpan kuis hasil generate LLM ke DB.
// POST /api/learn/quizzes  body: { trackId, quizzes: [{ question, options:[4], answer_index, explanation }] }
import { createClient } from "@libsql/client";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=UTF-8" },
  });

export const onRequestOptions = () => new Response(null, { status: 204 });

export const onRequestPost = async ({ request, env }) => {
  if (!env.TURSO_DATABASE_URL || !env.TURSO_AUTH_TOKEN) {
    return json({ error: "TURSO_DATABASE_URL / TURSO_AUTH_TOKEN belum diset." }, 500);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Body JSON tidak valid." }, 400);
  }

  const { trackId, quizzes } = body || {};
  if (!trackId || !Array.isArray(quizzes) || !quizzes.length) {
    return json({ error: "trackId & quizzes wajib." }, 400);
  }

  const db = createClient({
    url: String(env.TURSO_DATABASE_URL).replace(/^libsql:\/\//i, "https://"),
    authToken: env.TURSO_AUTH_TOKEN,
  });
  try {
    let inserted = 0;
    for (const item of quizzes) {
      if (!item || typeof item.question !== "string") continue;
      if (!Array.isArray(item.options) || item.options.length !== 4) continue;
      const ans = Number(item.answer_index);
      if (!Number.isInteger(ans) || ans < 0 || ans > 3) continue;
      const explanation = typeof item.explanation === "string" ? item.explanation : "";
      await db.execute(
        `INSERT INTO quizzes (id, track_id, question, options, answer_index, explanation, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(track_id, question) DO NOTHING`,
        [
          globalThis.crypto?.randomUUID?.() || `q_${Date.now()}_${inserted}`,
          trackId,
          item.question,
          JSON.stringify(item.options),
          ans,
          explanation,
          inserted,
        ]
      );
      inserted++;
    }
    return json({ ok: true, inserted });
  } catch (err) {
    console.error("[api/learn/quizzes] POST", err);
    return json({ error: "Internal error" }, 500);
  } finally {
    await db.close();
  }
};
