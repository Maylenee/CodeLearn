// EdgeOne Makers Agent — eksekusi kode server-side via Sandbox Atomic API.
// Route: agents/code-runner/index.js -> POST /code-runner
// Menggunakan context.sandbox.* (bukan context.tools) supaya deterministik
// tanpa LLM. Hanya tersedia di runtime Makers (eo:dev / deploy), bukan Vite.

import { rateLimit, clientKey, originAllowed, corsFor } from "../_shared/guard.js";

// Agent ini tidak memakai LLM, jadi tidak ada prompt yang bisa disuntik. Pengamannya:
// allowlist bahasa (tanpa fallback shell mentah), batas ukuran kode, rate limit,
// dan pembatasan origin (ALLOWED_ORIGINS).
const MAX_CODE_CHARS = 20_000;
const ALLOWED_LANGS = new Set([
  "html", "css", "js", "javascript", "node", "python", "py", "r",
  "bash", "sh", "shell", "cpp", "c", "java", "go", "rust",
]);

// Bahasa yang dijalankan via Jupyter kernel (runCode).
const RUNCODE_LANGS = {
  python: "python",
  py: "python",
  javascript: "javascript",
  js: "javascript",
  node: "javascript",
  r: "r",
  bash: "bash",
  sh: "bash",
  shell: "bash",
};

// Bahasa terkompilasi -> tulis file lalu build & run via commands.
const COMPILED = {
  cpp: { ext: "cpp", bin: true, build: (f, out) => `g++ -O2 -o ${out} ${f} && ${out}` },
  c: { ext: "c", bin: true, build: (f, out) => `gcc -O2 -o ${out} ${f} && ${out}` },
  java: {
    ext: "java",
    file: "Main.java",
    build: (f, out, dir) => `javac ${f} && java -cp ${dir} Main`,
  },
  go: { ext: "go", build: (f) => `go run ${f}` },
  rust: { ext: "rs", bin: true, build: (f, out) => `rustc -O ${f} -o ${out} && ${out}` },
};

// Bahasa web yang dirender via browser (preview visual). HTML parsial,
// CSS mentah, maupun JS mentah dibungkus jadi dokumen utuh lalu dijalankan
// di browser sungguhan — jadi CSS yang memanipulasi tampilan DAN JS yang
// memanipulasi DOM keduanya menghasilkan output visual yang benar,
// bukan sekadar console.log.
const WEB_PREVIEW_LANGS = new Set(["html", "css", "js", "javascript"]);

// TODO: konfirmasi ke dokumentasi resmi apakah `timeout` di runCode/commands.run
// memakai satuan detik atau milidetik. Set false kalau ternyata milidetik.
const TIMEOUT_IN_SECONDS = true;

// Ukuran render untuk preview web.
// Sengaja dibuat sempit (mendekati lebar panel) supaya saat gambar di-scale
// ke panel, konten TIDAK mengecil — malah tampil lebih besar & jelas.
// Zoom dipakai untuk memperbesar konten lebih jauh.
const RENDER_WIDTH = 680;
const RENDER_ZOOM = 1.3;
const RENDER_MIN_HEIGHT = 200;
const RENDER_MAX_HEIGHT = 4000; // batas atas jaga-jaga untuk halaman sangat panjang

// Set ALLOWED_ORIGINS (pisah koma) di env untuk production; kosong = '*'.
let _cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Makers-Conversation-Id, Authorization",
};
const corsHeaders = () => _cors;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=UTF-8", ...corsHeaders() },
  });

// Parsing body yang aman terhadap dua kemungkinan bentuk context.request.body:
// - platform yang sudah pre-parse JSON jadi object biasa
// - Fetch API standar, di mana .body adalah ReadableStream (typeof-nya JUGA 'object'!)
async function parseBody(context) {
  const raw = context.request.body;
  const looksPreParsed =
    raw &&
    typeof raw === "object" &&
    typeof raw.getReader !== "function" &&
    !(typeof ReadableStream !== "undefined" && raw instanceof ReadableStream);

  if (looksPreParsed) return raw;

  try {
    return await context.request.json();
  } catch {
    return {};
  }
}

// Deteksi bahasa dari isi kode (heuristik sederhana, bukan jaminan 100% akurat).
function detectLanguage(code) {
  const c = code.trim();
  if (!c) return "python";
  // Dokumen HTML (lengkap maupun parsial yang sudah berisi tag markup,
  // style, atau script) langsung di-render via browser — jangan di-deteksi
  // sebagai css/js supaya tidak dibungkus dua kali (nested <style>/<script>).
  if (
    /^<!DOCTYPE\s+html/i.test(c) ||
    /^<html[\s>]/i.test(c) ||
    /<style[\s>]/i.test(c) ||
    /<script[\s>]/i.test(c) ||
    /^<(head|body)[\s>]/i.test(c)
  )
    return "html";
  if (
    /^\s*(function|const|let|var|async|await|=>|console\.|document\.|window\.|fetch\(|import\s|export\s)/.test(
      c
    )
  )
    return "javascript";
  if (/^\s*(def|import|from|print|if\s+__name__\s*==|class\s+\w+\s*\(|lambda)/.test(c))
    return "python";
  if (/^#!\/(bin|usr)\/(bash|sh)/.test(c) || /^\s*(echo|cd|ls|mkdir|rm|grep|awk|sed\b|\|)/.test(c))
    return "bash";
  if (/^\s*(library\(|ggplot|data\.frame)/.test(c)) return "r";
  if (/^\s*(public\s+class|public\s+static\s+void\s+main)/.test(c)) return "java";
  if (/^\s*#include\s*[<"]/.test(c)) {
    if (/\b(cout|cin|std::|template\s*<|class\s+\w+\s*\{)/.test(c)) return "cpp";
    return "c";
  }
  if (/^\s*package\s+main\b/.test(c) || /^\s*func\s+main\s*\(/.test(c)) return "go";
  if (/^\s*(fn\s+main\s*\(|use\s+std::)/.test(c)) return "rust";
  // CSS dicek paling akhir karena polanya paling gampang salah tebak.
  // Selektor bisa berupa elemen (body, h1), class (.x), id (#x), maupun
  // kombinasi (div p, a:hover, .box > #id) — bukan cuma yang diawali . atau #.
  if (
    /^\s*@(media|keyframes|import|charset)/.test(c) ||
    /^\s*[.#]?[\w-]+(?:[,.#\s>~+*[\]="':]*[\w-]+)*\s*\{/.test(c)
  )
    return "css";
  return "python";
}

function toolTimeout(sec) {
  return TIMEOUT_IN_SECONDS ? sec : sec * 1000;
}

// Bungkus kode jadi dokumen HTML utuh sesuai bahasanya, supaya semua
// jalur preview web (html parsial ataupun css mentah) sama-sama bisa
// dirender lewat browser sandbox.
function wrapForPreview(effectiveLang, code) {
  if (effectiveLang === "html") {
    const isFullDoc = /^\s*<!DOCTYPE\s+html/i.test(code) || /^\s*<html[\s>]/i.test(code);
    if (isFullDoc) return code;
    // HTML parsial (tanpa <!DOCTYPE>/<html>) — bungkus jadi dokumen utuh.
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
</head>
<body>
${code}
</body>
</html>`;
  }
  if (effectiveLang === "css") {
    // CSS mentah tidak bisa dirender sendirian tanpa markup — kasih
    // beberapa elemen contoh netral supaya style-nya kelihatan efeknya.
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
${code}
  </style>
</head>
<body>
  <h1>Heading 1</h1>
  <p>Paragraf contoh untuk melihat efek CSS ini.</p>
  <button>Tombol</button>
  <div class="box">div.box</div>
</body>
</html>`;
  }
  if (effectiveLang === "js" || effectiveLang === "javascript") {
    // JS mentah dijalankan di browser sungguhan supaya manipulasi DOM
    // (document.*, window.*) bekerja. Tangkap juga console.* & error ke
    // window.__logs agar bisa ditampilkan sebagai teks yang bisa di-select.
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
</head>
<body>
<script>
window.__logs = [];
['log', 'info', 'warn', 'error'].forEach(function (m) {
  var orig = console[m];
  console[m] = function () {
    try { window.__logs.push(Array.prototype.join.call(arguments, ' ')); } catch (e) {}
    return orig.apply(console, arguments);
  };
});
window.onerror = function (e) { window.__logs.push('Error: ' + e); };
</script>
<script>
${code}
</script>
</body>
</html>`;
  }
  return code;
}

// Helper: set ukuran viewport, coba beberapa nama method yang mungkin
// dipakai SDK (jaga-jaga terhadap perbedaan versi).
async function setViewport(b, width, height) {
  if (typeof b.setViewportSize === "function") {
    try {
      await b.setViewportSize({ width, height });
      return true;
    } catch {
      /* noop */
    }
  }
  if (typeof b.setViewport === "function") {
    try {
      await b.setViewport({ width, height });
      return true;
    } catch {
      /* noop */
    }
  }
  return false;
}

// Render dokumen HTML via sandbox browser -> screenshot base64.
// Viewport disesuaikan ke tinggi konten ASLI (bukan dipaksa fix),
// supaya konten pendek tidak jadi kelihatan kecil di kanvas kosong.
// Dipakai untuk semua bahasa di WEB_PREVIEW_LANGS, bukan cuma 'html'.
// Render dokumen HTML via sandbox browser -> screenshot base64.
// Cukup set LEBAR viewport (supaya proporsi teks pas), dan biarkan
// fullPage:true yang menentukan tinggi capture sesuai konten asli —
// ini lebih andal daripada mengukur scrollHeight manual, karena
// browser sandbox-nya sendiri yang tahu tinggi konten sebenarnya.
async function renderPreview(context, effectiveLang, code, timeout, reqId) {
  const doc = wrapForPreview(effectiveLang, code);
  const file = `/tmp/preview-${reqId}.html`;
  await context.sandbox.files.write(file, doc);
  const b = context.sandbox.browser;

  // Tinggi awal tidak penting karena fullPage:true akan menimpanya
  // dengan tinggi konten asli saat screenshot diambil.
  await setViewport(b, RENDER_WIDTH, 600);
  await b.goto(`file://${file}`);

  // Zoom konten supaya tampil lebih besar saat di-scale ke panel.
  // (setViewport tidak tersedia di tool ini, jadi kita perbesar konten
  // lewat CSS zoom — screenshot tetap 1920 lebar, tapi teks di dalamnya
  // ikut membesar. Frontend menampilkan gambar ukuran asli, bukan w-full,
  // supaya tidak mengecil.)
  try {
    if (typeof b.evaluate === "function") {
      await b.evaluate(`document.documentElement.style.zoom = "${RENDER_ZOOM}"`);
    }
  } catch {
    /* noop */
  }

  const shot = await b.screenshot({ fullPage: true });
  const imageBase64 = shot.base64Image ?? shot.base64 ?? shot.image ?? null;

  // Ambil teks yang ter-render + log console (untuk JS) supaya bisa
  // di-select / copy di frontend (gambar screenshot sendiri tidak bisa di-select).
  let text = null;
  try {
    if (typeof b.evaluate === "function") {
      const innerR = await b.evaluate("document.body.innerText");
      const inner =
        innerR && typeof innerR === "object" && "data" in innerR
          ? innerR.data
          : typeof innerR === "string"
            ? innerR
            : "";
      const logsR = await b.evaluate('window.__logs ? window.__logs.join("\\n") : ""');
      const logs =
        logsR && typeof logsR === "object" && "data" in logsR
          ? logsR.data
          : typeof logsR === "string"
            ? logsR
            : "";
      text = [inner, logs].filter(Boolean).join("\n\n");
    }
  } catch {
    /* noop */
  }

  // `doc` berisi dokumen HTML utuh supaya frontend bisa merendernya secara
  // langsung di <iframe> (output nyata, bukan screenshot gambar). Link di
  // dalamnya tetap bisa di-klik (Ctrl/Cmd + Click membuka tab baru).
  return { ok: true, engine: "browser", doc, imageBase64, text, language: effectiveLang };
}

async function execute(context, language, code, timeoutSec, reqId) {
  const lang = (language || "").toLowerCase();
  const effectiveLang = lang === "auto" || !lang ? detectLanguage(code) : lang;
  const timeout = toolTimeout(timeoutSec);

  if (WEB_PREVIEW_LANGS.has(effectiveLang)) {
    return renderPreview(context, effectiveLang, code, timeout, reqId);
  }

  const rc = RUNCODE_LANGS[effectiveLang];
  if (rc) {
    const exec = await context.sandbox.runCode(code, { language: rc, timeout });
    return {
      ok: true,
      engine: "runCode",
      language: rc,
      logs: exec.logs ?? "",
      results: exec.results ?? null,
      error: exec.error ?? null,
    };
  }

  const comp = COMPILED[effectiveLang];
  if (comp) {
    const dir = `/tmp/run-${reqId}`;
    const fileName = comp.file ?? `main.${comp.ext}`;
    const file = `${dir}/${fileName}`;
    const out = `${dir}/out`;
    await context.sandbox.commands.run(`mkdir -p ${dir}`, { timeout });
    await context.sandbox.files.write(file, code);
    const r = await context.sandbox.commands.run(comp.build(file, out, dir), { timeout });
    return {
      ok: true,
      engine: "commands",
      language: effectiveLang,
      stdout: r.stdout ?? "",
      stderr: r.stderr ?? "",
      exitCode: r.exitCode ?? null,
      error: r.exitCode ? r.stderr || `Process exited with code ${r.exitCode}` : null,
    };
  }

  // Tidak ada fallback ke shell mentah: bahasa di luar allowlist ditolak di onRequest.
  throw new Error(`Bahasa "${effectiveLang}" tidak didukung.`);
}

export async function onRequest(context) {
  _cors = corsFor(context, "POST, OPTIONS");
  if (context.request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  // WAJIB sebelum production: cek autentikasi di sini.
  // Endpoint ini adalah eksekutor kode — tanpa auth, siapa pun yang tahu
  // URL-nya bisa menjalankan apa saja di sandboxmu.
  // try {
  //   requireAuth(context);
  // } catch (e) {
  //   return unauthorizedResponse(e.reason);
  // }

  if (!originAllowed(context)) return json({ ok: false, error: "Origin tidak diizinkan." }, 403);
  if (!rateLimit(`run:${clientKey(context)}`, 15, 60_000)) {
    return json({ ok: false, error: "Terlalu banyak eksekusi. Coba lagi sebentar." }, 429);
  }

  const body = await parseBody(context);
  const code = typeof body.code === "string" ? body.code : "";
  const language = typeof body.language === "string" ? body.language : "auto";
  const timeout = Number.isFinite(body.timeout)
    ? Math.min(Math.max(Math.trunc(body.timeout), 1), 60)
    : 15;

  if (!code) return json({ ok: false, error: "'code' is required" }, 400);
  if (code.length > MAX_CODE_CHARS) {
    return json({ ok: false, error: `Kode terlalu panjang (maks ${MAX_CODE_CHARS} karakter).` }, 413);
  }
  const lang = language.toLowerCase();
  if (lang !== "auto" && !ALLOWED_LANGS.has(lang)) {
    return json({ ok: false, error: "Bahasa tidak didukung." }, 400);
  }

  if (!context.sandbox) {
    return json(
      {
        ok: false,
        error: "Sandbox tidak tersedia. Jalankan lewat `npm run eo:dev` (atau deploy Makers).",
      },
      503
    );
  }

  // ID unik per-request supaya file temp tidak bentrok kalau ada request paralel.
  const reqId = crypto.randomUUID();

  try {
    const result = await execute(context, language, code, timeout, reqId);
    return json(result);
  } catch (err) {
    console.error("[code-runner]", err);
    return json({ ok: false, engine: "error", error: "Eksekusi gagal. Periksa kodenya lalu coba lagi." }, 500);
  }
}
