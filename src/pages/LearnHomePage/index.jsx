import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import Navbar from "../../components/Navbar";
import SectionCard from "../../components/SectionCard";
import TagMosaic from "../../components/TagMosaic";
import PillButton from "../../components/PillButton";
import { TOP_NAV, LANG_TABS } from "../../data/htmlTutorial";
import LangTabs from "../TutorialPage/LangTabs";
import HeroSection from "./HeroSection";
import BigLangSection from "./BigLangSection";
import SmallLangCard from "./SmallLangCard";
import LiveCodeEditor from "../../components/LiveCodeEditor";

// Urutan topic yang tampil sebagai section besar & kartu kecil.
// Konten (nama/tagline/warna) tetap diambil dari DB via /api/learn;
// contoh kode demo homepage tidak tersimpan di DB, jadi statis di sini.
const BIG_SLUGS = ["html", "css", "javascript", "python", "sql"];
const SMALL_SLUGS = ["php", "jquery", "java", "cpp", "w3-css", "bootstrap"];

const EXAMPLES = {
  html: [
    "<!DOCTYPE html>",
    "<html>",
    "<body>",
    "",
    "<h1>My First Heading</h1>",
    "<p>My first paragraph.</p>",
    "",
    "</body>",
    "</html>",
  ],
  css: [
    "body {",
    "  background-color: linen;",
    "}",
    "",
    "h1 {",
    "  color: maroon;",
    "  margin-left: 40px;",
    "}",
  ],
  javascript: [
    "function myFunction(p1, p2) {",
    "  return p1 * p2;",
    "}",
    "",
    "document.getElementById('demo')",
    "  .innerHTML =",
    "  myFunction(4, 3);",
  ],
  python: [
    "if 5 > 2:",
    "  print('Five is greater than two!')",
    "",
    "x = 5",
    "y = 'John'",
    "print(x)",
    "print(y)",
  ],
  sql: ["SELECT * FROM Customers", "WHERE Country = 'Mexico';"],
};

async function fetchTracks() {
  const res = await fetch("/api/learn");
  if (!res.ok) throw new Error(`/api/learn ${res.status}`);
  const data = await res.json();
  return data.tracks || [];
}

export default function LearnHomePage() {
  const [tracks, setTracks] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setTracks(null);
    setError(null);
    fetchTracks()
      .then((t) => {
        if (!cancelled) setTracks(t);
      })
      .catch((e) => {
        if (!cancelled) setError(e?.message || "Gagal memuat topics");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const { big, small, tags } = useMemo(() => {
    if (!tracks) return { big: [], small: [], tags: [] };
    const bySlug = new Map(tracks.map((t) => [t.slug, t]));
    const pick = (slugs) => slugs.map((s) => bySlug.get(s)).filter(Boolean);
    const b = pick(BIG_SLUGS);
    const s = pick(SMALL_SLUGS);
    const used = new Set([...BIG_SLUGS, ...SMALL_SLUGS]);
    const rest = tracks.filter((t) => !used.has(t.slug));
    return { big: b, small: s, tags: rest };
  }, [tracks]);

  return (
    <div className="font-sans text-[#1a2233] bg-white">
      <Navbar
        links={TOP_NAV}
        containerClassName="px-6 h-14"
        logoClassName="h-5 w-auto"
        navClassName="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-600"
        right={
          <div className="hidden md:flex items-center gap-2 bg-slate-100 rounded px-3 py-1.5 w-64">
            <input placeholder="Search..." className="bg-transparent text-sm outline-none flex-1" />
            <Search size={15} className="text-slate-400" />
          </div>
        }
      />
      <LangTabs tabs={LANG_TABS} />

      <HeroSection />

      {/* TOPIC BESAR dari /api/learn */}
      {!tracks && !error && (
        <div className="space-y-6 px-6 py-12" data-testid="topics-loading">
          {[0, 1].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      )}

      {error && !tracks && (
        <div className="mx-auto mt-8 max-w-lg rounded-md border border-slate-200 bg-slate-50 p-4 text-center text-[15px] text-slate-600">
          Gagal memuat topics: {error}
        </div>
      )}

      {tracks &&
        big.map((track, i) => (
          <BigLangSection
            key={track.slug}
            track={track}
            example={EXAMPLES[track.slug]}
            nextColor={
              i + 1 < big.length ? big[i + 1].color : small[0]?.color || "#ffffff"
            }
          />
        ))}

      {/* KARTU KECIL dari /api/learn */}
      {tracks && small.length > 0 && (
        <section className="grid md:grid-cols-2 gap-4 px-4 py-4">
          {small.map((track) => (
            <SmallLangCard key={track.slug} track={track} />
          ))}
        </section>
      )}

      {/* TAG MOSAIC dari track sisanya */}
      {tracks && tags.length > 0 && <TagMosaic tags={tags} />}

      {/* LOGIN / SIGN UP */}
      <SectionCard
        bg="bg-[#1a2233] text-white"
        title="Log in / Sign Up"
        subtitleClassName="mt-2 text-slate-300 text-sm max-w-lg mx-auto"
        subtitle="Create an account to track your progress, get your own website, and access other features and learning material."
      >
        <div className="mt-8 grid grid-cols-3 gap-4 max-w-lg mx-auto">
          {["My Profile", "My Website", "My Certificates"].map((label) => (
            <div
              key={label}
              className="bg-white/5 border border-white/10 rounded-lg p-4 flex flex-col items-center gap-2"
            >
              <div className="w-10 h-10 rounded-full bg-slate-600" />
              <span className="text-xs text-slate-300">{label}</span>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* CODE EDITOR */}
      <SectionCard
        bg="bg-[#0f1420] text-white"
        title="Code Editor"
        subtitleClassName="mt-2 text-slate-300 text-sm max-w-lg mx-auto"
        subtitle="With our online code editor, you can edit code and view the result in your browser."
        maxWidth="max-w-4xl"
      >
        <LiveCodeEditor />
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <PillButton to="/playground">Try Frontend Editor (HTML/CSS/JS)</PillButton>
          <PillButton variant="outline" to="/playground">
            Try Backend Editor (Python/PHP/Java/C..)
          </PillButton>
        </div>
      </SectionCard>

      {/* DEV TOOLS */}
      <SectionCard
        bg="bg-[#f3c6cf] text-[#1a2233]"
        title="Developer Tools"
        subtitleClassName="mt-2 text-sm opacity-80"
        subtitle="Free online tools for your everyday development tasks."
        button={<PillButton>Browse Tools</PillButton>}
      >
        <div className="mt-8 bg-white rounded-lg shadow p-6 max-w-md mx-auto flex items-center justify-between">
          <span className="text-sm font-semibold">Circle Crop Image</span>
          <div className="w-12 h-12 rounded-full bg-slate-200" />
        </div>
      </SectionCard>

      {/* WEEKLY PROBLEM */}
      <SectionCard
        bg="bg-[#1a2233] text-white"
        title="Weekly Problem"
        subtitleClassName="mt-2 text-slate-300 text-sm"
        subtitle="A new coding challenge every week — solve for the win."
        button={<PillButton>Start Solving</PillButton>}
      >
        <div className="mt-8 bg-[#0f1420] rounded-lg p-5 max-w-md mx-auto text-left">
          <p className="text-emerald-400 text-xs font-semibold">Palindrome Number</p>
          <p className="text-xs text-slate-400 mt-1">Easy</p>
        </div>
      </SectionCard>

      {/* BUILD A PROJECT */}
      <SectionCard
        bg="bg-[#bfe3cf] text-[#1a2233]"
        title="Build a Project"
        subtitleClassName="mt-2 text-sm opacity-80"
        subtitle="Step-by-step guides to help you build in your favorite language."
        button={<PillButton>Browse Projects</PillButton>}
      >
        <div className="mt-8 bg-white rounded-lg shadow p-6 max-w-md mx-auto text-left">
          <p className="text-sm font-semibold">Build a Personal Page</p>
        </div>
      </SectionCard>

      {/* CODE GAME */}
      <SectionCard
        bg="bg-[#3b2e5a] text-white"
        title="Code Game"
        subtitleClassName="mt-2 text-slate-300 text-sm"
        subtitle="Help the fox collect the coins while learning to code."
        button={<PillButton>Play Game</PillButton>}
      />

      {/* EXERCISES AND QUIZZES */}
      <SectionCard
        bg="bg-[#1a2233] text-white"
        title="Exercises and Quizzes"
        subtitleClassName="mt-2 text-slate-300 text-sm"
        subtitle="Test your skills."
      >
        <div className="mt-8 flex justify-center gap-4">
          <button
            type="button"
            className="bg-emerald-500 text-white text-sm font-semibold px-8 py-3 rounded hover:bg-emerald-600"
          >
            Exercises
          </button>
          <button
            type="button"
            className="bg-[#f2cf4a] text-[#1a2233] text-sm font-semibold px-8 py-3 rounded hover:brightness-95"
          >
            Quizzes
          </button>
        </div>
      </SectionCard>

      {/* WEB TEMPLATES */}
      <SectionCard
        bg="bg-[#a7dedb] text-[#1a2233]"
        title="Web Templates"
        subtitleClassName="mt-2 text-sm opacity-80"
        subtitle="Browse our selection of free responsive HTML templates."
        button={<PillButton>Browse Templates</PillButton>}
      >
        <div className="mt-8 grid grid-cols-3 gap-4 max-w-md mx-auto">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 bg-white rounded shadow" />
          ))}
        </div>
      </SectionCard>

      {/* FOOTER CTA */}
      <SectionCard
        bg="bg-[#0f1420] text-white"
        title="Kickstart your career"
        subtitleClassName="mt-2 text-slate-400 text-sm"
        subtitle="Get certified by completing a course today!"
      >
        <button
          type="button"
          className="mt-8 bg-emerald-500 text-white text-sm font-semibold px-8 py-3 rounded hover:bg-emerald-600 inline-flex items-center gap-2"
        >
          Get Started
        </button>
      </SectionCard>
    </div>
  );
}
