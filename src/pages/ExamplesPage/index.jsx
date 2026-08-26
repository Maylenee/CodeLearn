import { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import { TOP_NAV, LANG_TABS } from "../../data/htmlTutorial";

import { buildSidebarItems } from "../../sidebar";

async function fetchExamples(slug) {
  const res = await fetch(`/api/learn/examples?slug=${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(`/api/learn/examples?slug=${slug} ${res.status}`);
  return res.json();
}

import LangTabs from "../TutorialPage/LangTabs";
import TutorialSidebar from "../TutorialPage/TutorialSidebar";
import TutorialFooter from "../TutorialPage/TutorialFooter";
import AdCard from "../TutorialPage/AdCard";
import VideoAdCard from "../TutorialPage/VideoAdCard";
import ExampleSection from "./ExampleSection";
import MoreExamples from "./MoreExamples";

function titleCase(slug) {
  return slug.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function ExamplesPage() {
  const { slug = "html" } = useParams();
  const navigate = useNavigate();
  const [name, setName] = useState(titleCase(slug));
  const [sections, setSections] = useState([]);
  const [more, setMore] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [lessons, setLessons] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [references, setReferences] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoaded(false);
    setSections([]);
    setMore([]);
    fetchExamples(slug)
      .then((data) => {
        if (cancelled) return;
        setName(data.track?.name || titleCase(slug));
        setLessons(data.lessons || []);
        setExercises(data.exercises || []);
        setQuizzes(data.quizzes || []);
        setReferences(data.references || []);
        setSections(data.sections || []);
        setMore(data.more || []);
        setLoaded(true);
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn("[ExamplesPage] gagal memuat contoh:", err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Pola sama dengan LessonPage: payload kode disimpan di sessionStorage,
  // lalu dibuka di /playground?p=<id> supaya aman dari limit panjang URL.
  const openExample = useCallback(
    (item) => {
      if (!item?.code) return;
      const id = `pg_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
      try {
        sessionStorage.setItem(
          id,
          JSON.stringify({ code: item.code, lang: item.lang || "html", title: item.title })
        );
      } catch {
        /* sessionStorage tidak tersedia — tetap navigasi */
      }
      navigate(`/playground?p=${id}&from=${encodeURIComponent(`/learn/${slug}/examples`)}`);
    },
    [navigate, slug]
  );

  const sidebarItems = useMemo(() => {
    if (loading) return [];
    if (!lessons.length) return [];
    return buildSidebarItems({ lessons, slug, name, quizzes, exercises, references });
  }, [lessons, slug, name, quizzes, exercises, references, loading]);

  const empty = loaded && !sections.length && !more.length;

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
              title={`${name.toUpperCase()} TUTORIAL`}
              loading={loading}
              activeLabel={`${name} Examples`}
            />
            {!loading && <AdCard />}
            {!loading && <VideoAdCard />}
          </div>
        </aside>

        <main className="flex-1 min-w-0 lg:order-2">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <h1 className="text-[28px] font-bold text-slate-900">{name} Examples</h1>
          </div>

          <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
            In this tutorial you will find lots of {name} examples — at least one example for each
            topic. Click any example to edit and run it yourself in the editor.
          </p>

          {loading && (
            <div className="mt-6 space-y-4" data-testid="examples-loading">
              {[0, 1, 2].map((i) => (
                <div key={i}>
                  <div className="mb-2 h-5 w-40 animate-pulse rounded bg-slate-200" />
                  <div className="space-y-1.5">
                    {[0, 1, 2].map((j) => (
                      <div key={j} className="h-8 animate-pulse rounded-sm bg-slate-100" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {empty && (
            <div className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4 text-[15px] text-slate-600">
              No examples available for this track yet.
            </div>
          )}

          {sections.map((section) => (
            <ExampleSection
              key={section.title}
              title={section.title}
              items={section.items}
              onOpen={openExample}
            />
          ))}

          {!loading && more.length > 0 && <MoreExamples items={more} onOpen={openExample} />}
        </main>
      </div>

      <TutorialFooter />
    </div>
  );
}
