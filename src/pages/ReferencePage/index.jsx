import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import { TOP_NAV, LANG_TABS } from "../../data/htmlTutorial";
import { buildSidebarItems } from "../../sidebar";
import LangTabs from "../TutorialPage/LangTabs";
import TutorialSidebar from "../TutorialPage/TutorialSidebar";
import TutorialFooter from "../TutorialPage/TutorialFooter";

async function fetchTrack(slug) {
  const res = await fetch(`/api/learn?slug=${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(`/api/learn?slug=${slug} ${res.status}`);
  return res.json();
}

function InlineCode({ children }) {
  return (
    <code className="bg-slate-100 text-pink-600 text-[13px] px-1.5 py-0.5 rounded font-mono">
      {children}
    </code>
  );
}

function makeComponents() {
  return {
    pre: ({ children }) => (
      <pre className="bg-[#0f1420] text-slate-100 rounded-md p-4 font-mono text-[13px] leading-6 overflow-x-auto my-4">
        {children}
      </pre>
    ),
    code: ({ className, children }) => {
      const text = Array.isArray(children) ? children.join("") : String(children || "");
      if (className || text.includes("\n")) {
        return <code className={`${className || ""} text-slate-100`}>{children}</code>;
      }
      return <InlineCode>{children}</InlineCode>;
    },
    table: ({ children }) => (
      <div className="overflow-x-auto my-4">
        <table className="w-full text-[14px] text-left border-t border-slate-200">{children}</table>
      </div>
    ),
    tr: ({ children }) => <tr className="border-b border-slate-100 odd:bg-slate-50">{children}</tr>,
    th: ({ children }) => <th className="py-2 pr-4 font-semibold">{children}</th>,
    td: ({ children }) => <td className="py-2 pr-4 text-slate-700">{children}</td>,
    blockquote: ({ children }) => (
      <blockquote className="border-l-4 border-emerald-400 bg-emerald-50 px-4 py-2 my-4 text-[15px] text-slate-700">
        {children}
      </blockquote>
    ),
  };
}

export default function ReferencePage() {
  const { slug = "html", refSlug } = useParams();
  const [name, setName] = useState(slug.toUpperCase());
  const [references, setReferences] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setReferences([]);
    fetchTrack(slug)
      .then((data) => {
        if (cancelled) return;
        setName(data.track?.name || slug.toUpperCase());
        setReferences(data.references || []);
        setLessons(data.lessons || []);
        setQuizzes(data.quizzes || []);
        setExercises(data.exercises || []);
      })
      .catch((e) => {
        if (!cancelled) setError(e?.message || "Gagal memuat referensi");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Scroll ke referensi yang diminta (dari hash sidebar, mis. #sql-ref-keywords).
  useEffect(() => {
    const target = refSlug || window.location.hash.replace("#", "");
    if (!target || loading) return;
    requestAnimationFrame(() => {
      document.getElementById(`ref-${target}`)?.scrollIntoView({ block: "start" });
    });
  }, [refSlug, loading]);

  const sidebarItems = useMemo(() => {
    if (loading && !lessons.length) return [];
    return buildSidebarItems({ lessons, slug, name, quizzes, exercises, references });
  }, [lessons, slug, name, quizzes, exercises, references, loading]);

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      <Navbar
        links={TOP_NAV}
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
        <aside className="w-full lg:w-64 shrink-0 lg:order-1">
          <div className="lg:sticky lg:top-[72px] flex flex-col gap-6">
            <TutorialSidebar
              items={sidebarItems}
              title={`${name.toUpperCase()} REFERENCE`}
              loading={loading}
              activeLabel={undefined}
            />
          </div>
        </aside>

        <main className="flex-1 min-w-0 lg:order-2">
          <h1 className="text-[28px] font-bold text-slate-900 border-b border-slate-200 pb-2">
            {name} References
          </h1>

          {loading && <p className="mt-4 text-[15px] text-slate-500">Loading…</p>}

          {!loading && error && (
            <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4 text-[15px] text-slate-600">
              Gagal memuat referensi: {error}
            </div>
          )}

          {!loading && !error && !references.length && (
            <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4 text-[15px] text-slate-600">
              No references available for this track yet.
            </div>
          )}

          {references.map((r) => (
            <section key={r.id} id={`ref-${r.slug}`} className="scroll-mt-20 mt-8">
              <h2 className="text-[22px] font-bold text-slate-900 mb-3">{r.title}</h2>
              <div className="text-[15px] leading-relaxed text-slate-700 [&_p]:my-2 [&_li]:my-1">
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={makeComponents()}>
                  {r.content_md || ""}
                </ReactMarkdown>
              </div>
            </section>
          ))}
        </main>
      </div>

      <TutorialFooter />
    </div>
  );
}
