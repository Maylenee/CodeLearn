import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import { buildSidebarItems } from "../sidebar.js";
import { LangTabs, TutorialFooter, TutorialSidebar } from "../components/TutorialLayout.jsx";
import LearningProgress from "../components/LearningProgress.jsx";

import { fetchTrack, titleCase } from "../api.js";
function ExerciseRow({ name, count }) {
  return (
    <div className="flex items-center border-l-4 border-green-500 bg-white shadow-sm rounded-sm mb-2">
      <div className="flex-1 px-4 py-3">
        <p className="text-[15px] font-semibold text-slate-800">{name}</p>
        <p className="text-[12px] text-slate-500">{count} exercises</p>
      </div>
      <button
        type="button"
        className="mr-3 border border-slate-300 hover:bg-slate-50 text-[13px] text-slate-700 px-4 py-1.5 rounded-sm"
      >
        Open
      </button>
    </div>
  );
}

export default function ExercisesPage() {
  const { slug = "html" } = useParams();
  const [query, setQuery] = useState("");
  const [name, setName] = useState(titleCase(slug));
  const [lessons, setLessons] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [references, setReferences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchTrack(slug)
      .then((data) => {
        if (cancelled) return;
        setName(data.track?.name || titleCase(slug));
        setLessons(data.lessons || []);
        setExercises(data.exercises || []);
        setQuizzes(data.quizzes || []);
        setReferences(data.references || []);
        setGroups((data.exercises || []).map((g) => ({ name: g.name, count: g.exercises.length })));
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn("[ExercisesPage] gagal memuat:", err);
        setLessons([]);
        setGroups([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Semua dari database — tanpa fallback dummy.
  const list = groups || [];
  const filtered = list.filter((e) => e.name.toLowerCase().includes(query.toLowerCase()));
  const sidebarItems = useMemo(() => {
    if (loading) return [];
    if (!lessons.length) return [];
    return buildSidebarItems({ lessons, slug, name, quizzes, exercises, references });
  }, [lessons, slug, name, quizzes, exercises, references, loading]);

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
              activeLabel={`${name} Exercises`}
            />
          </div>
        </aside>

        <main className="flex-1 min-w-0 lg:order-2">
          {/* ad banner */}
          <div className="border border-slate-200 rounded-md flex items-center gap-4 p-3 mb-6">
            <div className="w-14 h-14 bg-slate-100 rounded shrink-0" />
            <div className="flex-1">
              <p className="text-[14px] font-semibold text-slate-800">100+ Templat Estetik</p>
              <p className="text-[12px] text-slate-500">PPT AI Gratis 2026</p>
              <p className="text-[11px] text-slate-400">
                Buat audiens dengan visual menawan. AI TeraBox atur desain, kamu santai.
              </p>
            </div>
            <button
              type="button"
              className="bg-blue-600 text-white text-[12px] font-semibold px-4 py-2 rounded-sm shrink-0"
            >
              OPEN ›
            </button>
          </div>

          <div className="flex items-center justify-between mb-6">
          </div>

          <p className="text-[15px] text-slate-700 mb-4">
            Test your {name} skills with exercises from all categories:
          </p>

          <div className="bg-slate-100 rounded-md p-5">
            <h2 className="text-[22px] font-bold text-slate-900 mb-1">Exercises</h2>
            <p className="text-[13px] text-slate-500 mb-4">
              Tip: <span className="text-green-600">Sign in</span> to track your progress.
            </p>

            <div className="flex items-center gap-3 mb-4">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                type="text"
                placeholder="Filter categories (e.g. heading, table, form, etc.)"
                className="flex-1 text-[13px] border border-slate-300 rounded-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600"
              />
              <span className="text-[12px] text-slate-500 whitespace-nowrap">
                0/{list.length} done
              </span>
            </div>

            {filtered.map((ex) => (
              <ExerciseRow key={ex.name} name={ex.name} count={ex.count} />
            ))}

            {list.length === 0 && (
              <p className="text-[14px] text-slate-500 text-center py-6">
                Belum ada latihan soal untuk {name} — segera hadir.
              </p>
            )}
          </div>

          <h2 className="text-[22px] font-bold text-slate-900 mt-8 mb-2">
            Log in to track your progress
          </h2>
          <p className="text-[14px] text-slate-700 mb-2">
            If you haven't already, <span className="text-green-600">sign up</span> to become a
            CodeLearner, and get points for every exercise you complete.
          </p>
          <p className="text-[14px] text-slate-700 mb-6">
            As a logged-in CodeLearn user you will have access to many features like{" "}
            <span className="text-green-600">your own web page</span>,{" "}
            <span className="text-green-600">track your learning progress</span>,{" "}
            <span className="text-green-600">receive personal guided paths</span>, and more.
          </p>

          <h2 className="text-[22px] font-bold text-slate-900 mb-2">The Exercise</h2>
          <p className="text-[14px] text-slate-700 mb-2">
            The exercises are a mix of "multiple choice" and "fill in the blanks" questions.
          </p>
          <p className="text-[14px] text-slate-700 mb-2">
            There are between 3 and 9 questions in each category.
          </p>
          <p className="text-[14px] text-slate-700 mb-2">
            The answer can be found in the corresponding tutorial chapter.
          </p>
          <p className="text-[14px] text-slate-700 mb-8">
            If you're stuck, or answer wrong, you can try again or hit the "Show Answer" button to
            see the correct answer.
          </p>


          <div className="flex items-center justify-between">
            <LearningProgress showBar={false} />
          </div>
        </main>
      </div>

      <TutorialFooter />
    </div>
  );
}
