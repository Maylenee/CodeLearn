import { useEffect, useState } from "react";

// Kartu kode beranda: kode diketik per tahap (HTML -> CSS -> JavaScript) dan hasilnya
// muncul bertahap di pratinjau. Pratinjau berupa elemen biasa (bukan iframe), jadi
// selalu tampil dan tidak bergantung pada pengaturan browser.
const STAGES = [
  {
    file: "index.html",
    code: `<h1>Halo, dunia!</h1>
<p>Ini halaman pertamaku.</p>
<button>Klik aku</button>`,
  },
  {
    file: "style.css",
    code: `h1 {
  color: #0e6e4b;
  font-size: 28px;
}
button {
  background: #0e6e4b;
  color: white;
  border-radius: 999px;
}`,
  },
  {
    file: "app.js",
    code: `const tombol = document.querySelector("button");
tombol.onclick = () => {
  tombol.textContent = "Berhasil!";
};`,
  },
];

// Pewarnaan sintaks ringan untuk tiga potongan di atas.
const TOKEN =
  /("[^"\n]*"?)|(<\/?[A-Za-z0-9]*>?)|(#[0-9a-f]{3,6}\b|\b\d+(?:\.\d+)?(?:px)?\b)|(\b(?:const|document|querySelector)\b)|([a-z-]+(?=\s*:))/g;
const COLOR = [null, "#e5c07b", "#7cbb9c", "#e5c07b", "#7cbb9c", "#9cc4d8"];

function highlight(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const g = m.findIndex((v, i) => i > 0 && v !== undefined);
    out.push(
      <span key={m.index} style={{ color: COLOR[g] }}>
        {m[0]}
      </span>
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function HeroCode() {
  const [stage, setStage] = useState(0);
  const [typed, setTyped] = useState("");
  const [clicked, setClicked] = useState(false);

  // Mengetik tahap saat ini, lalu pindah ke tahap berikutnya.
  useEffect(() => {
    const { code } = STAGES[stage];
    let n = 0;
    let t;
    setTyped("");
    setClicked(false);
    const tick = () => {
      n += 1;
      setTyped(code.slice(0, n));
      if (n < code.length) {
        t = setTimeout(tick, code[n - 1] === "\n" ? 240 : 30 + Math.random() * 35);
      } else {
        if (stage === 2) t = setTimeout(() => setClicked(true), 500); // "klik" tombol otomatis
        t = setTimeout(() => setStage((s) => (s + 1) % STAGES.length), 4200);
      }
    };
    t = setTimeout(tick, 400);
    return () => clearTimeout(t);
  }, [stage]);

  // Apa yang sudah terlihat di pratinjau, dihitung dari kode yang sudah diketik.
  const html = stage === 0 ? typed : STAGES[0].code;
  const css = stage === 0 ? "" : stage === 1 ? typed : STAGES[1].code;
  const showH1 = html.includes("</h1>");
  const showP = html.includes("</p>");
  const showBtn = html.includes("</button>");
  const h1Styled = css.includes("}"); // aturan h1 selesai diketik
  const btnStyled = css.split("}").length > 2; // aturan button selesai diketik

  return (
    <div className="overflow-hidden rounded-xl bg-slate-900 text-[13px]" aria-label="Contoh kode yang diketik otomatis">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
        <div className="ml-3 flex gap-1">
          {STAGES.map((s, i) => (
            <span
              key={s.file}
              className={`rounded-md px-2.5 py-1 font-mono text-xs transition-colors ${
                i === stage ? "bg-white/10 text-white" : "text-slate-400"
              }`}
            >
              {s.file}
            </span>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2">
        <pre className="m-0 min-h-[240px] overflow-hidden whitespace-pre-wrap break-words p-4 font-mono leading-relaxed text-slate-200">
          {highlight(typed)}
          <span className="hero-caret" aria-hidden="true" />
        </pre>

        <div className="border-t border-white/10 bg-white p-5 text-slate-900 md:border-l md:border-t-0">
          <p className="mb-3 font-mono text-[10px] uppercase tracking-widest text-slate-400">Hasil</p>
          {showH1 && (
            <h4
              className="hero-pop font-bold"
              style={{ fontSize: h1Styled ? 28 : 24, color: h1Styled ? "#0e6e4b" : "#1a1d1a" }}
            >
              Halo, dunia!
            </h4>
          )}
          {showP && <p className="hero-pop mt-2 text-sm text-slate-600">Ini halaman pertamaku.</p>}
          {showBtn && (
            <button
              type="button"
              tabIndex={-1}
              className="hero-pop mt-4 px-4 py-2 text-sm font-semibold transition-all"
              style={
                btnStyled
                  ? { background: "#0e6e4b", color: "#fff", borderRadius: 999, border: 0 }
                  : { background: "#efefef", color: "#111", borderRadius: 3, border: "1px solid #767676" }
              }
            >
              {clicked ? "Berhasil!" : "Klik aku"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
