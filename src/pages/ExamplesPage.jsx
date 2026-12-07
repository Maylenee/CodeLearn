import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import { buildSidebarItems } from "../sidebar.js";
import { LangTabs, TutorialSidebar, TutorialFooter } from "../components/TutorialLayout.jsx";

import { titleCase } from "../api.js";
function ExampleSection({ title, items, onOpen }) {
  return (
    <section className="mb-8">
      <h2 className="text-[19px] font-bold text-slate-900 mt-6 mb-2">{title}</h2>
      <ul className="divide-y divide-slate-200 border-t border-b border-slate-200">
        {items.map((item) => (
          <li key={item.id} className={items.indexOf(item) % 2 === 0 ? "bg-slate-100" : "bg-white"}>
            <button
              type="button"
              onClick={() => onOpen?.(item)}
              className="group flex w-full items-center justify-between gap-3 px-2 py-[7px] text-left text-[15px] text-slate-800 hover:text-green-700"
            >
              <span>{item.title}</span>
              <span className="shrink-0 text-[13px] font-semibold text-green-700 opacity-60 group-hover:opacity-100">
                Try it »
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MoreExamples({ items, onOpen }) {
  return (
    <section className="mt-10">
      <h2 className="text-[19px] font-bold text-slate-900 mb-2">More Examples</h2>
      <ul className="divide-y divide-slate-200 border-t border-b border-slate-200">
        {items.map((item, i) => (
          <li key={item.id || item.title} className={i % 2 === 0 ? "bg-slate-100" : "bg-white"}>
            <button
              type="button"
              onClick={() => onOpen?.(item)}
              className="group flex w-full items-center justify-between gap-3 px-2 py-[7px] text-left text-[15px] text-slate-800 hover:text-green-700"
            >
              <span>{item.title}</span>
              <span className="shrink-0 text-[13px] font-semibold text-green-700 opacity-60 group-hover:opacity-100">
                Try it »
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function fetchExamples(slug) {
  const res = await fetch(`/api/learn/examples?slug=${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(`/api/learn/examples?slug=${slug} ${res.status}`);
  return res.json();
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
      />
      <LangTabs />

      <div className="mx-auto flex max-w-[1180px] flex-col gap-8 px-5 py-8 lg:flex-row">
        <aside className="w-full lg:w-64 shrink-0 lg:order-1">
          <div className="lg:sticky lg:top-[7.75rem] flex flex-col gap-6">
            <TutorialSidebar
              items={sidebarItems}
              title={`${name.toUpperCase()} TUTORIAL`}
              loading={loading}
              activeLabel={`${name} Examples`}
            />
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
