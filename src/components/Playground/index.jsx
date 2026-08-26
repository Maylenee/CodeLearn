import { useEffect, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { EditorView } from "@codemirror/view";
import { html as htmlLang } from "@codemirror/lang-html";
import { css as cssLang } from "@codemirror/lang-css";
import { javascript as jsLang } from "@codemirror/lang-javascript";
import Navbar from "../Navbar";
import { TOP_NAV } from "../../data/htmlTutorial";

export function buildDoc({ html, css, js }) {
  const isFullDoc = /^\s*<!DOCTYPE\s+html/i.test(html) || /^\s*<html[\s>]/i.test(html);
  if (isFullDoc) return html;
  const head = [
    '  <meta charset="utf-8">',
    css ? `  <style>\n${css}\n  </style>` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const body = [
    html,
    js ? `  <script>\n${js}\n  </script>` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return `<!DOCTYPE html>
<html>
<head>
${head}
</head>
<body>
${body}
</body>
</html>`;
}

const TEXT_SIZE = "15px";

const fontSizeTheme = EditorView.theme({
  "&": { fontSize: TEXT_SIZE },
  ".cm-content": { fontSize: TEXT_SIZE },
  ".cm-gutters": { fontSize: TEXT_SIZE },
  ".cm-scroller": { lineHeight: "1.6", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" },
  ".cm-line": { padding: "0 8px" },
});

function extFor(lang) {
  const base =
    lang === "css" ? cssLang() : lang === "js" || lang === "javascript" ? jsLang() : htmlLang();
  return [base, fontSizeTheme, EditorView.lineWrapping];
}

function OutputView({ output, imageBase64 }) {
  if (output?.doc) {
    // Output nyata: render dokumen HTML langsung di iframe (bukan gambar).
    // Link di dalamnya bisa di-klik — Ctrl/Cmd + Click membuka tab baru.
    return (
      <div className="h-full w-full bg-white">
        <iframe
          title="preview"
          srcDoc={output.doc}
          sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-modals"
          className="h-full w-full border-0"
        />
      </div>
    );
  }
  if (imageBase64) {
    return (
      <div className="h-full w-full overflow-auto bg-white">
        {/* Ukuran asli (bukan w-full) supaya konten tidak menyusut saat
            di-scale ke panel — panel bisa di-scroll jika gambar lebih lebar. */}
        <div className="p-3">
          <img
            src={`data:image/png;base64,${imageBase64}`}
            alt="preview"
            className="block h-auto w-auto max-w-none"
          />
        </div>
        {output?.text ? (
          <div className="border-t border-slate-200 p-3">
            <div className="mb-1 text-[12px] font-semibold text-slate-500">
              Teks hasil (bisa di-select &amp; copy):
            </div>
            <pre className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-slate-800">
              {output.text}
            </pre>
          </div>
        ) : null}
      </div>
    );
  }
  if (!output) {
    return (
      <div className="p-4 text-[15px] italic text-slate-400">
        Klik tombol <span className="font-semibold">Run</span> (▶) di atas untuk mengeksekusi kode
        via EdgeOne sandbox.
      </div>
    );
  }
  if (output.running) {
    return <div className="p-4 text-[15px] text-slate-400">Menjalankan di sandbox…</div>;
  }
  if (!output.ok) {
    return <pre className="whitespace-pre-wrap p-4 text-[15px] text-red-600">{output.error}</pre>;
  }
  const lines = [];
  if (output.engine === "runCode") {
    const logs = output.logs;
    if (logs) {
      if (Array.isArray(logs.stdout)) lines.push(logs.stdout.join(""));
      else if (typeof logs === "string") lines.push(logs);
      if (Array.isArray(logs.stderr) && logs.stderr.length) lines.push(logs.stderr.join(""));
    }
    if (output.results != null) lines.push(JSON.stringify(output.results, null, 2));
    if (output.error) lines.push(`Error: ${output.error}`);
  } else if (output.engine === "browser") {
    lines.push("(HTML dirender langsung di panel preview di atas)");
  } else {
    if (output.stdout) lines.push(output.stdout);
    if (output.stderr) lines.push(output.stderr);
    if (output.error) lines.push(output.error);
  }
  const text = lines.join("\n").trim();
  return (
    <pre className="whitespace-pre-wrap p-4 font-mono text-[15px] leading-relaxed text-slate-100">
      {text || "(tidak ada output)"}
    </pre>
  );
}

const iconBtn =
  "flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-60";

export default function Playground({
  initialCode = "",
  initialLanguage = "html",
  initialDoc = null,
  title,
  onBack,
}) {
  const [code, setCode] = useState(initialCode);
  const [theme, setTheme] = useState("dark");
  const [output, setOutput] = useState(initialDoc ? { doc: initialDoc } : null);
  const [imageBase64, setImageBase64] = useState(null);
  const [running, setRunning] = useState(false);

  const convId = useRef(`codelearn-${Date.now()}-${Math.random().toString(36).slice(2)}`).current;

  useEffect(() => {
    setCode(initialCode);
    setImageBase64(null);
    // Preview instan untuk contoh frontend (HTML/CSS/JS) tanpa perlu Run —
    // sama seperti perilaku editor "Try it Yourself" W3Schools.
    setOutput(initialDoc ? { doc: initialDoc } : null);
  }, [initialCode, initialDoc]);

  // Live preview untuk contoh frontend saat kode diedit (debounce ringan),
  // supaya terasa seperti editor Try-it-Yourself W3Schools.
  const liveTimer = useRef(null);
  function handleCodeChange(v) {
    setCode(v);
    if (!["html", "css", "js", "javascript"].includes(initialLanguage)) return;
    if (liveTimer.current) clearTimeout(liveTimer.current);
    liveTimer.current = setTimeout(() => {
      const doc =
        initialLanguage === "css"
          ? buildDoc({ css: v })
          : initialLanguage === "js" || initialLanguage === "javascript"
            ? buildDoc({ js: v })
            : v;
      setOutput(doc.trim() ? { doc } : null);
    }, 350);
  }

  async function runCode() {
    setRunning(true);
    setOutput({ running: true });
    setImageBase64(null);
    try {
      const res = await fetch("/code-runner", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Makers-Conversation-Id": convId,
        },
        body: JSON.stringify({ language: "auto", code, timeout: 20 }),
      });
      const data = await res.json();
      setOutput(data);
      if (data.imageBase64) setImageBase64(data.imageBase64);
    } catch (e) {
      setOutput({ ok: false, error: e?.message || String(e) });
    } finally {
      setRunning(false);
    }
  }

  function saveCode() {
    try {
      const key = `codelearn:playground:${title || "untitled"}`;
      localStorage.setItem(key, JSON.stringify({ code, savedAt: Date.now() }));
      setOutput({ ok: true, engine: "info", stdout: "Kode disimpan di browser (localStorage)." });
    } catch (e) {
      setOutput({ ok: false, error: `Gagal menyimpan: ${e?.message || e}` });
    }
  }

  return (
    <div className="font-sans text-[#1a2233] bg-white min-h-screen flex flex-col">
      <Navbar
        links={TOP_NAV}
        activeTopic={(title || "").toUpperCase()}
        containerClassName="px-6 h-14"
        logoClassName="h-5 w-auto"
        navClassName="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-600"
      />

      <div className="flex items-center gap-2 border-b bg-slate-50 px-4 py-2">
        <button type="button" onClick={onBack} title="Back" className={iconBtn}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </button>
        <span className="text-[15px] font-semibold text-slate-800">
          Try it Yourself{title ? ` · ${title}` : ""}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={saveCode} title="Save" className={iconBtn}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            title="Change theme"
            className={iconBtn}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={runCode}
            disabled={running}
            title="Run"
            className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Editor kiri, output kanan lebih lebar */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
        {/* Editor */}
        <div className="flex min-h-0 min-w-0 flex-col border-r">
          <CodeMirror
            value={code}
            height="100%"
            theme={theme}
            extensions={extFor(initialLanguage)}
            onChange={handleCodeChange}
            className="flex-1 overflow-auto"
          />
        </div>

        {/* Output (sandbox) */}
        <div className="flex min-h-0 min-w-0 flex-col bg-[#0d1117]">
          <div className="border-b bg-slate-800 px-3 py-1.5 text-[12px] font-semibold text-slate-300">
            Result
          </div>
          <div className="flex-1 overflow-auto">
            <OutputView output={output} imageBase64={imageBase64} />
          </div>
        </div>
      </div>
    </div>
  );
}
