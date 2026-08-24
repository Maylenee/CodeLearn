import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bookmark, Search } from "lucide-react";
import Navbar from "../../components/Navbar";
import { TOP_NAV, LANG_TABS } from "../../data/htmlTutorial";
import { buildSidebarItems } from "../../sidebar";

async function postJson(path, body) {
  const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Terjadi kesalahan.");
  return data;
}

async function fetchTrack(slug) {
  const res = await fetch(`/api/learn?slug=${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(`/api/learn?slug=${slug} ${res.status}`);
  return res.json();
}

async function fetchBookmarks(userId) {
  const res = await fetch(`/api/dashboard/bookmarks?userId=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(`/api/dashboard/bookmarks ${res.status}`);
  return res.json();
}

async function addBookmark(payload) {
  return postJson("/api/dashboard/bookmarks", payload);
}

async function removeBookmark({ userId, lessonId, trackId }) {
  const q = new URLSearchParams();
  q.set("userId", userId);
  if (lessonId) q.set("lessonId", lessonId);
  if (trackId) q.set("trackId", trackId);
  const res = await fetch(`/api/dashboard/bookmarks?${q.toString()}`, { method: "DELETE" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Gagal menghapus bookmark.");
  return data;
}
import LangTabs from "../TutorialPage/LangTabs";
import TutorialSidebar from "../TutorialPage/TutorialSidebar";
import AdCard from "../TutorialPage/AdCard";
import VideoAdCard from "../TutorialPage/VideoAdCard";
import TutorialFooter from "../TutorialPage/TutorialFooter";
import LearningProgress from "../../components/LearningProgress";

function titleCase(slug) {
  return slug.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Some content_md coming from the API has had its real line breaks collapsed
 * into single spaces somewhere upstream (scraper/importer bug) — e.g.
 * "HTML is the standard... ## What is HTML? - HTML stands for..." all on one
 * line. Markdown needs blank lines to know where a heading/list/blockquote
 * starts, so a flattened string like that renders as one giant paragraph —
 * and a fenced ``` code block with no line breaks isn't a valid fence at
 * all, so the raw HTML tags inside it get silently dropped by ReactMarkdown
 * as unrendered inline HTML.
 *
 * This is a *best-effort* repair for already-broken data — the real fix is
 * to stop stripping newlines wherever content_md gets written/scraped.
 * Headings are the trickiest part: once flattened there's no delimiter
 * between a heading's title and the paragraph glued right after it, so this
 * guesses the boundary using a few cues (a trailing "?", the title
 * literally repeating at the start of the next sentence, or the next word
 * being a generic sentence-starter like "the"/"since"/"all").
 */
function normalizeFlattenedMarkdown(raw) {
  if (!raw) return raw;
  if (raw.includes("\n\n")) return raw;

  let text = raw.trim();

  // 1) Protect fenced code examples before anything else touches them,
  // preserving each block's language so CSS/JS examples don't get relabelled
  // as HTML on restore.
  const codeBlocks = [];
  text = text.replace(/```(\w+)?\s*\n?([\s\S]*?)```/g, (_, lang, code) => {
    codeBlocks.push({ lang: (lang || "html").toLowerCase(), code: code.trim() });
    return `\uE000CODEBLOCK${codeBlocks.length - 1}\uE000`;
  });

  // 2) Headings: guess where each title ends instead of letting it run into
  // the paragraph glued right after it.
  const HEADING_STOPWORDS = new Set([
    "the",
    "a",
    "an",
    "this",
    "these",
    "some",
    "have",
    "since",
    "all",
    "below",
    "if",
  ]);
  const MAX_TITLE_WORDS = 8;

  function extractTitle(words) {
    const n = Math.min(words.length, MAX_TITLE_WORDS);
    for (let i = 0; i < n; i++) {
      if (/\?$/.test(words[i])) return words.slice(0, i + 1);
      if (words[i].startsWith("#") || words[i].startsWith("\u0000CODEBLOCK"))
        return words.slice(0, i);
      if (words[i] === "-") return words.slice(0, i);
    }
    for (let L = Math.min(4, Math.floor(words.length / 2)); L >= 1; L--) {
      const a = words.slice(0, L).join(" ").toLowerCase();
      const b = words
        .slice(L, 2 * L)
        .join(" ")
        .toLowerCase();
      if (a && a === b) return words.slice(0, L);
    }
    for (let i = 1; i < n; i++) {
      if (HEADING_STOPWORDS.has(words[i].toLowerCase())) return words.slice(0, i);
    }
    return words.slice(0, n);
  }

  const headingRe = /(#{1,6})\s+/g;
  let out = "";
  let cursor = 0;
  let match;
  while ((match = headingRe.exec(text))) {
    out += text.slice(cursor, match.index).trim() + "\n\n";
    const rest = text.slice(headingRe.lastIndex);
    const words = rest.split(/\s+/).filter(Boolean);
    const title = extractTitle(words);
    const titleStr = title.join(" ");
    out += `${match[1]} ${titleStr}\n\n`;

    const consumedLen = words.slice(0, title.length).join(" ").length;
    cursor = headingRe.lastIndex + rest.indexOf(titleStr) + consumedLen;
    headingRe.lastIndex = cursor;
  }
  out += text.slice(cursor).trim();
  text = out;

  // 3) "Note: ..." -> blockquote
  text = text.replace(/\sNote:\s/g, "\n\n> **Note:** ");

  // 4) Table row boundaries: "...cell | |---|---| | next row..." -> newline
  // between rows (rows get glued back-to-back as "| |" when flattened).
  text = text.replace(/\|\s\|/g, "|\n|");

  // 5) Bullet list items: " - Foo - Bar" -> "\n- Foo\n- Bar"
  text = text.replace(/\s-\s/g, "\n- ");

  // 6) Restore the protected code blocks as real fenced blocks, keeping the
  // original language so the "Try it Yourself" playground routes them right.
  text = text.replace(/\uE000CODEBLOCK(\d+)\uE000/g, (_, i) => {
    const b = codeBlocks[Number(i)];
    return `\n\n\`\`\`${b.lang}\n${b.code}\n\`\`\`\n\n`;
  });

  return text.replace(/\n{3,}/g, "\n\n").trim();
}

function Code({ children }) {
  return (
    <code className="bg-slate-100 text-pink-600 text-[13px] px-1.5 py-0.5 rounded font-mono">
      {children}
    </code>
  );
}

function ExampleCard({ children, code = "", lang = "html", onTry }) {
  return (
    <div className="bg-slate-100 rounded-md p-5 my-6">
      <p className="text-[15px] font-bold text-slate-700 mb-3">Example</p>
      {/* text-blue-700 matches CodeLearn's code-sample color used in the mockup */}
      <pre className="bg-white rounded-sm p-4 font-mono text-[13px] leading-6 overflow-x-auto text-blue-700">
        {children}
      </pre>
      <button
        type="button"
        onClick={() => onTry && onTry(code, lang)}
        className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-semibold px-4 py-2.5 rounded-sm"
      >
        Try it Yourself »
      </button>
    </div>
  );
}

/**
 * Browser-chrome mockup, matching the "Web Browsers" section of the mockup.
 * Usage in content_md:
 *
 * ```browser-preview
 * index.htm
 * file:///C:/Users/myuser/Desktop/index.htm
 * ---
 * # My First Heading
 * My first paragraph.
 * ```
 * (first line = tab title, second line = address bar, everything after the
 * `---` separator is rendered inside the mock page: a leading `#` line
 * becomes the bold heading, the rest are paragraph lines)
 */
function BrowserMock({ tabTitle, addressBar, heading, paragraphs }) {
  return (
    <div className="border border-slate-300 rounded-md overflow-hidden my-4 max-w-md">
      <div className="bg-slate-100 border-b border-slate-300 px-3 py-1.5 flex items-center gap-2">
        <span className="text-[11px] text-slate-600">{tabTitle}</span>
        <span className="ml-auto text-slate-400 text-[11px]">— ▢ ✕</span>
      </div>
      <div className="bg-slate-50 border-b border-slate-300 px-3 py-1.5 flex items-center gap-2 text-[10px] text-slate-500">
        <span>‹</span>
        <span>›</span>
        <span>⟳</span>
        <span className="flex-1 bg-white border border-slate-300 rounded-sm px-2 py-0.5 truncate">
          {addressBar}
        </span>
      </div>
      <div className="p-4 bg-white">
        {heading && <p className="text-[18px] font-bold text-slate-900">{heading}</p>}
        {paragraphs.map((p, i) => (
          <p key={i} className="text-[13px] text-slate-700 mt-1">
            {p}
          </p>
        ))}
      </div>
    </div>
  );
}

function StructureBox({ children, className = "" }) {
  return (
    <div
      className={`border border-slate-300 rounded-sm bg-white px-3 py-2 text-[13px] font-mono text-slate-700 ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Nested-box "HTML Page Structure" diagram from the mockup.
 * `head` and `body` are arrays of raw tag strings, e.g.
 * head: ["<title>Page title</title>"]
 * body: ["<h1>This is a heading</h1>", "<p>This is a paragraph.</p>"]
 */
function PageStructureDiagram({ head = [], body = [] }) {
  return (
    <div className="bg-slate-100 rounded-md p-4 my-4">
      <div className="border-2 border-slate-300 rounded-sm bg-slate-50 p-3">
        <p className="font-mono text-[13px] text-slate-700 mb-2">&lt;html&gt;</p>

        <div className="border-2 border-slate-300 rounded-sm bg-slate-100 p-3 mb-3">
          <p className="font-mono text-[13px] text-slate-700 mb-2">&lt;head&gt;</p>
          <div className="space-y-2 mb-2">
            {head.map((line, i) => (
              <StructureBox key={i}>{line}</StructureBox>
            ))}
          </div>
          <p className="font-mono text-[13px] text-slate-700">&lt;/head&gt;</p>
        </div>

        <div className="border-2 border-slate-300 rounded-sm bg-slate-100 p-3 mb-2">
          <p className="font-mono text-[13px] text-slate-700 mb-2">&lt;body&gt;</p>
          <div className="border-2 border-slate-300 rounded-sm bg-white p-3 space-y-2">
            {body.map((line, i) => (
              <StructureBox key={i}>{line}</StructureBox>
            ))}
          </div>
          <p className="font-mono text-[13px] text-slate-700 mt-2">&lt;/body&gt;</p>
        </div>

        <p className="font-mono text-[13px] text-slate-700">&lt;/html&gt;</p>
      </div>
    </div>
  );
}

/** Parses the mini-DSL used inside ```browser-preview fenced blocks. */
function parseBrowserPreview(raw) {
  const [meta, page = ""] = raw.split(/\n-{3,}\n/);
  const [tabTitle = "index.htm", addressBar = ""] = meta.split("\n").map((s) => s.trim());
  const lines = page
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const heading = lines[0]?.startsWith("#") ? lines[0].replace(/^#\s*/, "") : null;
  const paragraphs = heading ? lines.slice(1) : lines;
  return { tabTitle, addressBar, heading, paragraphs };
}

/** Parses the mini-DSL used inside ```page-structure fenced blocks. */
function parsePageStructure(raw) {
  const [headPart = "", bodyPart = ""] = raw.split(/\n-{3,}\n/);
  const toLines = (s) =>
    s
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  return { head: toLines(headPart), body: toLines(bodyPart) };
}

/** Video block, only rendered when the lesson actually has a video. */
function LessonVideo({ title, embedUrl }) {
  return (
    <div className="bg-[#0f1420] rounded-md p-6 text-center my-8">
      <p className="text-white text-[15px] font-semibold mb-4">Video: {title}</p>
      {embedUrl ? (
        <div className="rounded-md overflow-hidden aspect-video">
          <iframe
            src={embedUrl}
            title={title}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="bg-slate-800 rounded-md h-40 flex items-center justify-center">
          <span className="text-white text-3xl">▶</span>
        </div>
      )}
    </div>
  );
}

function NoteBox({ children }) {
  return (
    <div className="bg-yellow-100 rounded-md px-5 py-4 text-[14px] text-slate-800 my-6">
      {children}
    </div>
  );
}

function makeMarkdownComponents(onTry) {
  return {
    h2: ({ children }) => (
      <h2 className="text-[24px] font-bold text-slate-900 mt-8 mb-3">{children}</h2>
    ),
    h3: ({ children }) => (
      <h3 className="text-[20px] font-bold text-slate-900 mt-7 mb-2">{children}</h3>
    ),
    h4: ({ children }) => (
      <h4 className="text-[18px] font-bold text-slate-900 mt-6 mb-2">{children}</h4>
    ),
    h5: ({ children }) => (
      <h5 className="text-[16px] font-bold text-slate-900 mt-5 mb-2">{children}</h5>
    ),
    p: ({ children }) => (
      <p className="text-[15px] text-slate-700 leading-relaxed my-3">{children}</p>
    ),
    a: ({ children, href }) => (
      <a
        href={href}
        className="text-emerald-600 underline hover:text-emerald-700"
        target="_blank"
        rel="noreferrer"
      >
        {children}
      </a>
    ),
    ul: ({ children }) => (
      <ul className="list-disc pl-5 text-[15px] text-slate-700 space-y-1 my-3">{children}</ul>
    ),
    ol: ({ children }) => (
      <ol className="list-decimal pl-5 text-[15px] text-slate-700 space-y-1 my-3">{children}</ol>
    ),
    blockquote: ({ children }) => <NoteBox>{children}</NoteBox>,
    // `pre` normally wraps every fenced code block in the "Example" card, but a
    // couple of languages are actually custom diagrams, not runnable code —
    // intercept those here before they hit ExampleCard.
    pre: ({ children }) => {
      const codeEl = Array.isArray(children) ? children[0] : children;
      const className = codeEl?.props?.className || "";
      const rawChildren = codeEl?.props?.children;
      const text = Array.isArray(rawChildren) ? rawChildren.join("") : String(rawChildren || "");
      const langMatch = className.match(/language-([\w-]+)/);
      const lang = langMatch ? langMatch[1].toLowerCase() : "html";

      if (className.includes("browser-preview")) {
        return <BrowserMock {...parseBrowserPreview(text)} />;
      }
      if (className.includes("page-structure")) {
        return <PageStructureDiagram {...parsePageStructure(text)} />;
      }
      return (
        <ExampleCard code={text} lang={lang} onTry={onTry}>
          {children}
        </ExampleCard>
      );
    },
    code: ({ className, children }) => {
      const text = Array.isArray(children) ? children.join("") : String(children || "");
      if (className || text.includes("\n")) {
        return <code className={`${className || ""} text-slate-800`}>{children}</code>;
      }
      return <Code>{children}</Code>;
    },
    table: ({ children }) => (
      <div className="overflow-x-auto my-6">
        <table className="w-full text-[14px] text-left border-t border-slate-200">{children}</table>
      </div>
    ),
    tr: ({ children }) => <tr className="border-b border-slate-100 odd:bg-slate-50">{children}</tr>,
    th: ({ children }) => <th className="py-2 pr-4 font-semibold">{children}</th>,
    td: ({ children }) => <td className="py-2 pr-4 text-slate-700">{children}</td>,
    hr: () => <hr className="my-6 border-slate-200" />,
  };
}

function NextPrevBar({ slug, prev, next }) {
  const prevBtn = prev ? (
    <Link
      to={`/learn/${slug}/${prev.slug}`}
      className="flex items-center gap-1 border border-slate-300 rounded-sm px-4 py-2 text-[14px] text-slate-700 hover:bg-slate-50"
    >
      ‹ Previous
    </Link>
  ) : (
    <span className="w-24" />
  );

  const mid = <LearningProgress showBar={false} />;

  const nextBtn = next ? (
    <Link
      to={`/learn/${slug}/${next.slug}`}
      className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm px-5 py-2 text-[14px] font-semibold"
    >
      Next ›
    </Link>
  ) : (
    <span className="w-24" />
  );

  return (
    <div className="flex items-center justify-between">
      {prevBtn}
      {mid}
      {nextBtn}
    </div>
  );
}

export default function LessonPage() {
  const { slug = "html", lessonSlug } = useParams();
  const navigate = useNavigate();
  const fallbackName = useMemo(() => titleCase(slug), [slug]);
  const userId = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("codelearn_user") || "null")?.id || null;
    } catch {
      return null;
    }
  }, []);
  const [track, setTrack] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [references, setReferences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookmarked, setBookmarked] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);

  const name = track?.name || fallbackName;

  const index = lessons.findIndex((l) => l.slug === lessonSlug);
  const lesson = index >= 0 ? lessons[index] : null;
  const prev = index > 0 ? lessons[index - 1] : null;
  const next = index >= 0 && index < lessons.length - 1 ? lessons[index + 1] : null;

  useEffect(() => {
    if (!userId || !lesson) {
      setBookmarked(false);
      return;
    }
    let alive = true;
    fetchBookmarks(userId)
      .then((d) => {
        if (!alive) return;
        const found = (d.bookmarks || []).some((b) => b.lessonId === lesson.id);
        setBookmarked(found);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [userId, lesson]);

  // Progres real: XP + streak diberikan HANYA saat user benar-benar
  // membaca/menyelesaikan lesson — dipicu ketika ia scroll mencapai bagian
  // bawah konten (mirip CodeLearn), bukan sekadar diam di halaman.
  const endRef = useRef(null);
  const recordedRef = useRef(false);

  useEffect(() => {
    recordedRef.current = false;
  }, [lesson?.id]);

  useEffect(() => {
    if (!userId || !lesson) return;
    const markDone = () => {
      if (recordedRef.current) return;
      recordedRef.current = true;
      // Panggil endpoint progres langsung (tanpa lewat lib).
      fetch("/api/learn/lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          trackId: track?.id,
          lessonId: lesson.id,
          kind: "lesson",
          status: "completed",
        }),
      })
        .then(() => {
          // Kabari badge progres di mana pun ia render supaya XP & streak
          // langsung ter-refresh (real, sesuai DB).
          window.dispatchEvent(new Event("codelearn:progress-updated"));
        })
        .catch(() => {});
    };

    const el = endRef.current;
    if (!el) return;

    // Picu saat sentinel di bawah konten masuk viewport (user sudah scroll
    // menuntaskan bacaan). Untuk lesson pendek (sentinel langsung kelihatan),
    // observer tetap memicu saat mount.
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) markDone();
      },
      { threshold: 0.1 }
    );
    obs.observe(el);

    // Fallback: kalau dalam 30 detik belum terpicu (konten sangat pendek &
    // belum sempat di-scroll), tetap tandai selesai.
    const fallback = setTimeout(markDone, 30000);

    return () => {
      obs.disconnect();
      clearTimeout(fallback);
    };
  }, [userId, lesson, track?.id]);

  const handleTry = useCallback(
    (code, lang) => {
      const id = `pg_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
      try {
        sessionStorage.setItem(
          id,
          JSON.stringify({ code: code || "", lang, title: lesson?.title })
        );
      } catch {
        /* sessionStorage mungkin tidak tersedia — lanjut saja */
      }
      const from = lessonSlug ? `/learn/${slug}/${lessonSlug}` : `/learn/${slug}`;
      navigate(`/playground?p=${id}&from=${encodeURIComponent(from)}`);
    },
    [navigate, lesson?.title, slug, lessonSlug]
  );

  const handleBookmark = async () => {
    if (!userId) {
      alert("Please sign in to bookmark lessons.");
      return;
    }
    if (!lesson) return;
    setSavingBookmark(true);
    try {
      if (bookmarked) {
        await removeBookmark({ userId, lessonId: lesson.id });
        setBookmarked(false);
      } else {
        await addBookmark({
          userId,
          trackId: track?.id,
          lessonId: lesson.id,
          title: lesson.title,
          url: `/learn/${slug}/${lesson.slug}`,
        });
        setBookmarked(true);
      }
    } catch (e) {
      alert(e.message || "Gagal menyimpan bookmark.");
    } finally {
      setSavingBookmark(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchTrack(slug)
      .then((data) => {
        if (cancelled) return;
        setTrack(data.track || null);
        setLessons(data.lessons || []);
        setExercises(data.exercises || []);
        setQuizzes(data.quizzes || []);
        setReferences(data.references || []);
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn("[LessonPage] gagal fetch:", err);
        setLessons([]);
        setExercises([]);
        setQuizzes([]);
        setReferences([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const contentMd = useMemo(() => {
    const md = normalizeFlattenedMarkdown(lesson?.content_md || "");
    // Judul chapter sudah ditampilkan besar di header, jadi buang H1 pertama
    // agar tidak duplikat di dalam konten.
    return md.replace(/^\s*#\s+.*(\r?\n|$)/, "").replace(/^\s+/, "");
  }, [lesson?.content_md]);

  const sidebarItems = useMemo(() => {
    if (loading) return [];
    if (!lessons.length) {
      return slug === "html" ? null : [{ type: "group", label: `${name} Tutorial` }];
    }
    return buildSidebarItems({ lessons, slug, name, quizzes, exercises, references, lessonSlug });
  }, [lessons, slug, name, quizzes, exercises, references, loading, lessonSlug]);

  return (
    <div className="font-sans text-[#1a2233] bg-white min-h-screen">
      <Navbar
        links={TOP_NAV}
        activeTopic={name.toUpperCase()}
        activeRight="Sign In"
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

      <div className="flex flex-col lg:flex-row gap-8 px-6 py-8">
        <aside className="w-full lg:w-64 shrink-0 order-1">
          <div className="lg:sticky lg:top-[72px] flex flex-col gap-6">
            <TutorialSidebar
              items={sidebarItems || []}
              title={`${name.toUpperCase()} TUTORIAL`}
              loading={loading}
              activeLabel={lesson?.title}
            />
            {!loading && <AdCard />}
            {!loading && <VideoAdCard />}
          </div>
        </aside>

        <main className="flex-1 min-w-0 order-2 max-w-3xl">
          {loading ? (
            <div className="space-y-3">
              <div className="h-8 w-1/3 bg-slate-100 rounded animate-pulse" />
              <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
              <div className="h-4 w-5/6 bg-slate-100 rounded animate-pulse" />
              <div className="h-40 w-full bg-slate-100 rounded animate-pulse" />
            </div>
          ) : !lesson ? (
            <div className="text-center py-20">
              <h1 className="text-2xl font-black">Lesson tidak ditemukan</h1>
              <Link
                to={`/learn/${slug}`}
                className="inline-block mt-4 text-emerald-600 font-semibold underline"
              >
                Kembali ke {name} Tutorial
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-6 flex items-start justify-between gap-4">
                <h1 className="text-3xl font-black text-[#1a2233]">{lesson?.title}</h1>
                <button
                  type="button"
                  onClick={handleBookmark}
                  disabled={savingBookmark}
                  title={bookmarked ? "Remove bookmark" : "Bookmark this lesson"}
                  className="mt-1 shrink-0 rounded-md p-2 hover:bg-slate-100 disabled:opacity-50"
                >
                  <Bookmark
                    size={22}
                    className={bookmarked ? "fill-emerald-600 text-emerald-600" : "text-slate-400"}
                  />
                </button>
              </div>

              {/* progress bar — isian mengikuti scroll halaman, konsisten dgn TutorialPage */}
              <LearningProgress className="mb-6" />

              <div className="flex items-center justify-between">
                {prev ? (
                  <Link
                    to={`/learn/${slug}/${prev.slug}`}
                    className="flex items-center gap-1 border border-slate-300 rounded-sm px-4 py-2 text-[14px] text-slate-700 hover:bg-slate-50"
                  >
                    ‹ Previous
                  </Link>
                ) : (
                  <span />
                )}
                {next ? (
                  <Link
                    to={`/learn/${slug}/${next.slug}`}
                    className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm px-5 py-2 text-[14px] font-semibold"
                  >
                    Next ›
                  </Link>
                ) : (
                  <span />
                )}
              </div>

              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={makeMarkdownComponents(handleTry)}
              >
                {contentMd || "Konten sedang disiapkan."}
              </ReactMarkdown>

              {lesson.video_title && (
                <LessonVideo title={lesson.video_title} embedUrl={lesson.video_embed_url} />
              )}

              {(exercises.length > 0 || quizzes.length > 0) && (
                <div className="mt-10 grid gap-4 md:grid-cols-2">
                  {exercises.length > 0 && (
                    <div className="bg-[#0f1420] rounded-lg p-6 text-white">
                      <p className="text-lg font-bold">{name} Exercises</p>
                      <p className="text-sm text-slate-300 mt-1">
                        Test your {name} knowledge with the chapter exercises.
                      </p>
                      <Link
                        to={`/learn/${slug}/exercises`}
                        className="mt-4 inline-block bg-emerald-500 text-white text-sm font-semibold px-5 py-2 rounded hover:bg-emerald-600"
                      >
                        See all {name} Exercises »
                      </Link>
                    </div>
                  )}
                  {quizzes.length > 0 && (
                    <div className="border border-slate-200 rounded-lg p-6">
                      <p className="text-lg font-bold">{name} Quiz</p>
                      <p className="text-sm text-slate-600 mt-1">
                        Test your {name} skills with the {name} quiz.
                      </p>
                      <Link
                        to={`/learn/${slug}/quiz`}
                        className="mt-4 inline-block bg-sky-600 text-white text-sm font-semibold px-5 py-2 rounded hover:bg-sky-700"
                      >
                        Start {name} Quiz »
                      </Link>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-12 pt-6 border-t border-slate-200">
                <NextPrevBar
                  slug={slug}
                  prev={prev}
                  next={next}
                  index={index}
                  total={lessons.length}
                  title={lesson?.title}
                />
              </div>

              {/* sentinel: saat masuk viewport -> lesson dianggap selesai dibaca */}
              <div ref={endRef} className="h-px" aria-hidden="true" />
            </>
          )}
        </main>
      </div>

      <TutorialFooter />
    </div>
  );
}
