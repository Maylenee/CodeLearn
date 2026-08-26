import { useMemo, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { EditorView } from "@codemirror/view";
import { html as htmlLang } from "@codemirror/lang-html";
import { css as cssLang } from "@codemirror/lang-css";
import { javascript as jsLang } from "@codemirror/lang-javascript";

const TEXT_SIZE = "13px";

const fontSizeTheme = EditorView.theme({
  "&": { fontSize: TEXT_SIZE },
  ".cm-content": { fontSize: TEXT_SIZE },
  ".cm-gutters": { fontSize: TEXT_SIZE },
  ".cm-scroller": { lineHeight: "1.6", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" },
  ".cm-line": { padding: "0 8px" },
});

function extFor(lang) {
  const base =
    lang === "css"
      ? cssLang()
      : lang === "js" || lang === "javascript"
        ? jsLang()
        : htmlLang();
  return [base, fontSizeTheme, EditorView.lineWrapping];
}

function buildDoc({ html }) {
  const isFullDoc =
    /^\s*<!DOCTYPE\s+html/i.test(html) || /^\s*<html[\s>]/i.test(html);
  if (isFullDoc) return html;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>${html}</body></html>`;
}

const FRONTEND_SAMPLE = `<!DOCTYPE html>
<html>
<body>
  <h1>My First Heading</h1>
  <p>
    My first paragraph. Open
    <a href="https://codelearn.edgeone.dev" target="_blank" rel="noopener">
      this link
    </a>
    with Ctrl/Cmd + Click.
  </p>
</body>
</html>`;

const BACKEND_SAMPLE = `# Python example
def greet(name):
    return f"Hello, {name}!"

print(greet("World"))
# Click Run to execute in the sandbox`;

function MacBar({ url }) {
  return (
    <div className="flex items-center justify-between bg-[#1a2233] px-4 py-2.5">
      <div className="flex gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
      </div>
      <span className="font-mono text-xs text-slate-400">{url}</span>
    </div>
  );
}

export default function LiveCodeEditor() {
  const [tab, setTab] = useState("frontend");
  const [frontendCode, setFrontendCode] = useState(FRONTEND_SAMPLE);
  const [backendCode, setBackendCode] = useState(BACKEND_SAMPLE);

  const srcDoc = useMemo(() => buildDoc({ html: frontendCode }), [frontendCode]);

  return (
    <div className="mt-8 overflow-hidden rounded-lg bg-[#1a2233] shadow-xl text-left">
      <MacBar url="www.devacademy.com/tryit/" />
      <div className="flex text-xs">
        <button
          type="button"
          onClick={() => setTab("frontend")}
          className={`px-4 py-2 font-semibold ${
            tab === "frontend" ? "bg-emerald-600 text-white" : "text-slate-400"
          }`}
        >
          Frontend
        </button>
        <button
          type="button"
          onClick={() => setTab("backend")}
          className={`px-4 py-2 font-semibold ${
            tab === "backend" ? "bg-emerald-600 text-white" : "text-slate-400"
          }`}
        >
          Backend
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2">
        {/* EDITOR — teks asli, bisa di-select & di-edit */}
        <div className="min-h-[260px] border-b border-white/10 md:border-b-0 md:border-r md:border-white/10">
          {tab === "frontend" ? (
            <CodeMirror
              value={frontendCode}
              height="100%"
              theme="dark"
              extensions={extFor("html")}
              onChange={setFrontendCode}
              className="h-full text-[13px]"
            />
          ) : (
            <CodeMirror
              value={backendCode}
              height="100%"
              theme="dark"
              extensions={extFor("python")}
              onChange={setBackendCode}
              className="h-full text-[13px]"
            />
          )}
        </div>

        {/* OUTPUT — preview nyata, link bisa di-klik (Ctrl/Cmd + Click) */}
        <div className="min-h-[260px] bg-white">
          {tab === "frontend" ? (
            <iframe
              title="preview"
              srcDoc={srcDoc}
              sandbox="allow-same-origin allow-popups allow-scripts allow-forms allow-modals"
              className="h-full w-full border-0"
            />
          ) : (
            <pre className="h-full w-full overflow-auto whitespace-pre-wrap p-4 font-mono text-[13px] leading-relaxed text-slate-800">
              {`$ python main.py
Hello, World!`}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
