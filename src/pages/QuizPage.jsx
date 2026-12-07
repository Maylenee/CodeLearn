import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import { buildSidebarItems } from "../sidebar.js";
import { LangTabs, TutorialFooter, TutorialSidebar } from "../components/TutorialLayout.jsx";
import LearningProgress from "../components/LearningProgress.jsx";

import { titleCase } from "../api.js";
async function fetchQuiz(slug) {
  // Prioritas: agent /quiz (generate + cache lewat LLM). Kalau agent gagal
  // (mis. env agent tidak punya akses TURSO), fallback ke cloud-function
  // /api/learn yang punya akses DB — supaya quiz & sidebar tetap muncul.
  try {
    const res = await fetch(`/quiz?slug=${encodeURIComponent(slug)}`);
    if (res.ok) return await res.json();
  } catch {
    /* agent tidak tersedia, lanjut fallback */
  }
  const res = await fetch(`/api/learn?slug=${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(`/api/learn?slug=${slug} ${res.status}`);
  return res.json();
}








function QuestionItem({ q, index, answer, onAnswer }) {
  return (
    <div className="border border-slate-200 rounded-md p-4 mb-4">
      <p className="text-[14px] font-semibold text-slate-900 mb-3">
        {index + 1}. {q.question}
      </p>
      <div className="flex flex-col gap-2">
        {q.options.map((opt, i) => {
          let cls = "border-slate-300 hover:bg-slate-50";
          if (answer !== undefined) {
            if (i === q.answer_index) cls = "border-green-500 bg-green-50 text-green-900";
            else if (i === answer) cls = "border-red-400 bg-red-50 text-red-800";
            else cls = "border-slate-200 text-slate-400";
          }
          return (
            <button
              key={i}
              type="button"
              onClick={() => onAnswer(i)}
              className={`text-left text-[13px] border rounded-sm px-3 py-2 transition-colors ${cls}`}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {answer !== undefined && q.explanation && (
        <p className="text-[12px] text-slate-500 mt-2">{q.explanation}</p>
      )}
    </div>
  );
}

export default function QuizPage() {
  const { slug = "html" } = useParams();
  const [name, setName] = useState(titleCase(slug));
  const [lessons, setLessons] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [references, setReferences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState({});

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchQuiz(slug)
      .then((data) => {
        if (cancelled) return;
        setName(data.track?.name || titleCase(slug));
        setLessons(data.lessons || []);
        setExercises(data.exercises || []);
        setQuizzes(data.quizzes || []);
        setReferences(data.references || []);
        setAnswers({});
        setStarted(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn("[QuizPage] fallback ke data statis:", err);
        setLessons([]);
        setQuizzes([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const count = quizzes.length;
  const answered = Object.keys(answers).length;
  const score = quizzes.reduce((s, q) => s + (answers[q.id] === q.answer_index ? 1 : 0), 0);
  const finished = started && answered > 0 && answered === count;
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
              activeLabel={`${name} Quiz`}
            />
          </div>
        </aside>

        <main className="flex-1 min-w-0 lg:order-2">

          <p className="text-[15px] text-slate-700 mb-6">
            You can test your {name} skills with CodeLearn's Quiz.
          </p>

          <h2 className="text-[24px] font-bold text-slate-900 mb-2">The Test</h2>
          <p className="text-[15px] text-slate-700 mb-2">
            The test contains {count || "40"} questions and there is no time limit.
          </p>
          <p className="text-[15px] text-slate-700 mb-6">
            The test is not official, it's just a nice way to see how much you know, or don't know,
            about {name}.
          </p>

          <h2 className="text-[24px] font-bold text-slate-900 mb-2">Count Your Score</h2>
          <p className="text-[15px] text-slate-700 mb-6">
            You will get 1 point for each correct answer. At the end of the Quiz, your total score
            will be displayed. Maximum score is {count || "40"} points.
          </p>

          {!count && (
            <div className="bg-amber-50 border-l-4 border-amber-300 rounded-r-md px-5 py-4 text-[14px] text-slate-700 mb-6">
              Quiz untuk {name} belum tersedia — segera hadir.
            </div>
          )}

          {count > 0 && !started && (
            <div className="bg-slate-100 rounded-md p-6 mb-6">
              <h3 className="text-[22px] font-bold text-slate-900 mb-1">Start the Quiz</h3>
              <p className="text-[15px] text-slate-700 mb-4">{count} questions. Good luck!</p>
              <button
                type="button"
                onClick={() => setStarted(true)}
                className="flex items-center gap-1 bg-blue-500 hover:bg-blue-600 text-white text-[14px] font-semibold px-4 py-2.5 rounded-sm"
              >
                Start the {name} Quiz ›
              </button>
            </div>
          )}

          {count > 0 && started && (
            <>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[13px] text-slate-500">
                  {answered}/{count} answered
                </span>
                <span className="text-[13px] font-semibold text-slate-700">
                  Score: {score}/{count}
                </span>
              </div>
              {quizzes.map((q, i) => (
                <QuestionItem
                  key={q.id}
                  q={q}
                  index={i}
                  answer={answers[q.id]}
                  onAnswer={(idx) => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                />
              ))}
              {finished && (
                <div className="bg-green-50 border border-green-200 rounded-md p-5 text-center mb-6">
                  <p className="text-[18px] font-bold text-green-800">
                    Quiz finished! You scored {score}/{count}
                  </p>
                  <p className="text-[13px] text-green-700 mt-1">
                    {score === count
                      ? "Perfect score — Quiz Master!"
                      : score >= count * 0.7
                        ? "Great job, keep it up!"
                        : "Review the material and try again."}
                  </p>
                </div>
              )}
            </>
          )}

          <div className="bg-yellow-100 rounded-md px-5 py-4 text-[14px] text-slate-800 mb-8">
            If you don't know {name}, we suggest that you read our{" "}
            <span className="underline">{name} Tutorial</span> from scratch.
          </div>



          <div className="flex items-center justify-between">
            <LearningProgress showBar={false} />
          </div>
        </main>
      </div>

      <TutorialFooter />
    </div>
  );
}
