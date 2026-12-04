import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Code2, ListChecks, MessageCircle } from "lucide-react";
import Navbar from "../components/Navbar.jsx";
import LiveCodeEditor from "../components/LiveCodeEditor.jsx";
import { TrackIcon } from "../components/icons.jsx";
import { TutorialFooter } from "../components/TutorialLayout.jsx";

const btn =
  "inline-flex items-center rounded-md border-2 border-slate-900 px-4 py-2 text-sm font-semibold shadow-sm transition-transform hover:-translate-y-0.5";

const FEATURES = [
  { icon: BookOpen, title: "Materi singkat", text: "Bab demi bab, mudah diikuti dari nol.", bg: "bg-green-500", fg: "text-slate-900" },
  { icon: Code2, title: "Coba langsung", text: "Edit kode dan lihat hasilnya di browser.", bg: "bg-slate-900", fg: "text-white" },
  { icon: ListChecks, title: "Latihan & kuis", text: "Uji pemahamanmu dan kumpulkan XP.", bg: "bg-green-200", fg: "text-slate-900" },
  { icon: MessageCircle, title: "Tanya AI", text: "Buntu? Tanya asisten kapan saja.", bg: "bg-white", fg: "text-slate-900" },
];

// Header kartu memakai warna dari logo CodeLearn (hijau, mint, ink), bergantian.
const SHADES = [
  "bg-green-500 text-slate-900",
  "bg-slate-900 text-white",
  "bg-green-200 text-slate-900",
  "bg-green-600 text-white",
  "bg-green-300 text-slate-900",
  "bg-slate-700 text-white",
];

function TrackCard({ track, index }) {
  const short = track.name.split(".")[0];
  return (
    <article className="flex flex-col overflow-hidden rounded-lg border-2 border-slate-900 bg-white shadow-md">
      <div className={`flex items-center gap-3 border-b-2 border-slate-900 p-4 ${SHADES[index % SHADES.length]}`}>
        <span className="grid h-12 w-12 place-items-center rounded-md border-2 border-slate-900 bg-white">
          <TrackIcon slug={track.slug} name={track.name} mono="#111c26" size={32} />
        </span>
        <h3 className="font-display text-xl font-bold leading-tight">{track.name}</h3>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="flex-1 text-sm text-slate-600">{track.tagline}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to={`/learn/${track.slug}`} className={`${btn} bg-green-500`}>
            Belajar {short}
          </Link>
          {track.exercise_count > 0 && (
            <Link to={`/learn/${track.slug}/exercises`} className={`${btn} bg-white hover:bg-green-100`}>
              Latihan ({track.exercise_count})
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export default function LearnHomePage() {
  const [tracks, setTracks] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let off = false;
    fetch("/api/learn")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`/api/learn ${r.status}`))))
      .then((d) => !off && setTracks(d.tracks || []))
      .catch((e) => !off && setError(e?.message || "Gagal memuat topik"));
    return () => {
      off = true;
    };
  }, []);

  const first = tracks?.[0];

  return (
    <div className="min-h-screen font-sans text-slate-900">
      <Navbar />

      {/* HERO */}
      <section className="relative overflow-hidden border-b-2 border-slate-900 bg-green-100">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-green-300/60" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-green-200" />
        <div className="relative mx-auto grid max-w-[1180px] items-center gap-8 px-5 py-14 md:grid-cols-[1.1fr_.9fr]">
          <div>
            <p className="mb-3 inline-block rounded-md border-2 border-slate-900 bg-green-500 px-3 py-1 text-xs font-bold tracking-wide">
              BELAJAR · LATIHAN · KUIS
            </p>
            <h1 className="font-display text-4xl font-bold leading-tight md:text-5xl">
              Belajar coding dengan <span className="rounded-md bg-green-500 px-2">praktik langsung.</span>
            </h1>
            <p className="mt-4 max-w-xl text-slate-700">
              Baca materi singkat, coba kodenya di editor, kerjakan latihan dan kuis, lalu pantau
              progres belajarmu. Tanya asisten AI kapan saja saat buntu.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {first && (
                <Link to={`/learn/${first.slug}`} className={`${btn} bg-slate-900 text-white`}>
                  Mulai belajar
                </Link>
              )}
              <Link to="/playground" className={`${btn} bg-white hover:bg-green-200`}>
                Buka Playground
              </Link>
            </div>
          </div>
          <div className="rounded-lg border-2 border-slate-900 bg-white p-3 shadow-xl">
            <LiveCodeEditor />
          </div>
        </div>
      </section>

      {/* FITUR */}
      <section className="mx-auto grid max-w-[1180px] gap-4 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(({ icon: Icon, title, text, bg, fg }) => (
          <div key={title} className={`rounded-lg border-2 border-slate-900 p-5 shadow-md ${bg} ${fg}`}>
            <Icon size={26} />
            <h3 className="mt-3 font-display text-lg font-bold">{title}</h3>
            <p className="mt-1 text-sm opacity-90">{text}</p>
          </div>
        ))}
      </section>

      {/* JALUR BELAJAR */}
      <section className="border-y-2 border-slate-900 bg-green-50">
        <div className="mx-auto max-w-[1180px] px-5 py-12">
          <h2 className="mb-6 font-display text-2xl font-bold">Jalur belajar</h2>

          {!tracks && !error && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-testid="topics-loading">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-48 animate-pulse rounded-lg border-2 border-slate-200 bg-white" />
              ))}
            </div>
          )}
          {error && !tracks && (
            <p className="rounded-lg border-2 border-slate-900 bg-green-100 p-4 text-sm">
              Gagal memuat topik: {error}
            </p>
          )}
          {tracks && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {tracks.map((t, i) => (
                <TrackCard key={t.slug} track={t} index={i} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* AJAKAN */}
      <section className="bg-green-500">
        <div className="mx-auto flex max-w-[1180px] flex-col items-center justify-between gap-4 px-5 py-10 text-center md:flex-row md:text-left">
          <div>
            <h2 className="font-display text-2xl font-bold">Siap mulai belajar hari ini?</h2>
            <p className="mt-1 text-sm">Pilih satu jalur, kerjakan satu bab, dan lihat progresmu naik.</p>
          </div>
          <div className="flex gap-3">
            {first && (
              <Link to={`/learn/${first.slug}`} className={`${btn} bg-slate-900 text-white`}>
                Mulai sekarang
              </Link>
            )}
            <Link to="/playground" className={`${btn} bg-white`}>
              Coba Playground
            </Link>
          </div>
        </div>
      </section>

      <TutorialFooter className="" />
    </div>
  );
}
