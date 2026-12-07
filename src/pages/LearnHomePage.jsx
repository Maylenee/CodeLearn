import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Navbar from "../components/Navbar.jsx";
import HeroCode from "../components/HeroCode.jsx";
import { TrackIcon } from "../components/icons.jsx";
import { TutorialFooter } from "../components/TutorialLayout.jsx";

const PRINSIP = [
  { no: "01", title: "Materi ringkas", text: "Satu konsep per bab, dengan contoh yang bisa langsung dijalankan." },
  { no: "02", title: "Coba di tempat", text: "Ubah kodenya dan lihat hasilnya saat itu juga, tanpa pasang apa pun." },
  { no: "03", title: "Latihan & kuis", text: "Uji pemahamanmu, kumpulkan XP, dan lihat progresmu bertambah." },
  { no: "04", title: "Tanya asisten", text: "Buntu di tengah jalan? Tanyakan saja, jawabannya mengikuti materi." },
];

function TrackRow({ track, index }) {
  const short = track.name.split(".")[0];
  return (
    <li className="group grid items-center gap-x-6 gap-y-3 border-t border-slate-200 py-5 transition-colors hover:bg-white/70 md:grid-cols-[3rem_2.5rem_1fr_auto] md:px-3">
      <span className="hidden font-mono text-xs text-slate-400 md:block">{String(index + 1).padStart(2, "0")}</span>
      <TrackIcon slug={track.slug} name={track.name} mono="#0b5a3e" size={28} />
      <div>
        <h3 className="font-display text-xl">{track.name}</h3>
        <p className="mt-0.5 text-sm text-slate-600">{track.tagline}</p>
      </div>
      <div className="flex items-center gap-5 text-sm">
        {track.exercise_count > 0 && (
          <Link to={`/learn/${track.slug}/exercises`} className="text-slate-600 underline-offset-4 hover:text-green-700 hover:underline">
            Latihan ({track.exercise_count})
          </Link>
        )}
        <Link
          to={`/learn/${track.slug}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-900 px-4 py-1.5 font-medium transition-colors group-hover:bg-slate-900 group-hover:text-white"
        >
          Belajar {short} <ArrowRight size={14} />
        </Link>
      </div>
    </li>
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
    <div className="min-h-screen bg-paper text-slate-900">
      <Navbar />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-green-100/70 blur-3xl" />
        <div className="relative mx-auto grid max-w-[1180px] items-center gap-12 px-5 pb-16 pt-14 md:grid-cols-[1.05fr_.95fr] md:pt-20">
          <div>
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-green-700">Belajar coding</p>
            <h1 className="text-[2.5rem] leading-[1.1] md:text-[3.4rem]">
              Belajar coding lewat <span className="text-green-700">praktik</span>, bukan hafalan.
            </h1>
            <p className="mt-6 max-w-lg text-[1.05rem] leading-relaxed text-slate-600">
              Baca materi singkat, jalankan kodenya di editor, lalu kerjakan latihan dan kuis.
              Progresmu tersimpan, dan asisten siap membantu saat kamu buntu.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              {first && (
                <Link
                  to={`/learn/${first.slug}`}
                  className="inline-flex items-center gap-2 rounded-full bg-green-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-green-800"
                >
                  Mulai belajar <ArrowRight size={16} />
                </Link>
              )}
              <Link to="/playground" className="text-sm font-medium underline decoration-slate-300 underline-offset-[6px] hover:decoration-green-700">
                Buka Playground
              </Link>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
            <HeroCode />
          </div>
        </div>
      </section>

      {/* PRINSIP */}
      <section className="border-y border-slate-200 bg-white/60">
        <div className="mx-auto grid max-w-[1180px] gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {PRINSIP.map((p) => (
            <div key={p.no}>
              <span className="font-mono text-xs text-green-700">{p.no}</span>
              <h3 className="mt-2 font-display text-lg">{p.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* JALUR BELAJAR */}
      <section className="mx-auto max-w-[1180px] px-5 py-16">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-3xl">Jalur belajar</h2>
          {tracks && <span className="text-sm text-slate-500">{tracks.length} topik</span>}
        </div>

        {!tracks && !error && (
          <ul data-testid="topics-loading">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} className="h-20 animate-pulse border-t border-slate-200" />
            ))}
          </ul>
        )}
        {error && !tracks && (
          <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
            Gagal memuat topik: {error}
          </p>
        )}
        {tracks && (
          <ul className="border-b border-slate-200">
            {tracks.map((t, i) => (
              <TrackRow key={t.slug} track={t} index={i} />
            ))}
          </ul>
        )}
      </section>

      {/* AJAKAN */}
      <section className="mx-auto max-w-[1180px] px-5 pb-4">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-green-800 px-8 py-10 text-green-50 md:flex-row md:items-center md:px-12">
          <div>
            <h2 className="text-3xl text-white">Mulai dari satu bab hari ini.</h2>
            <p className="mt-2 max-w-md text-green-100/80">Pilih satu jalur dan kerjakan perlahan. Progresmu akan menyusul.</p>
          </div>
          {first && (
            <Link
              to={`/learn/${first.slug}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-paper px-6 py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-white"
            >
              Mulai sekarang <ArrowRight size={16} />
            </Link>
          )}
        </div>
      </section>

      <TutorialFooter />
    </div>
  );
}
