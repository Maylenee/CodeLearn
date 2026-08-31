import React, { useState, useEffect } from "react";
import { X, RotateCcw, ArrowRight } from "lucide-react";

const HtmlLogo = () => (
  <svg viewBox="0 0 24 24" className="w-14 h-14">
    <path fill="#E44D26" d="M3 2l1.6 18L12 22l7.4-2L21 2H3z" />
    <path fill="#fff" d="M12 4v16.4l6-1.6L19.3 4H12z" />
  </svg>
);

function Overlay({ children, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-start justify-center overflow-y-auto py-10 z-50">
      <button
        onClick={onClose}
        className="fixed top-6 right-6 text-slate-700 hover:text-slate-900"
      >
        <X className="w-6 h-6" />
      </button>
      {children}
    </div>
  );
}

// Step 1: intro modal
function IntroStep({ onClose, onStart }) {
  return (
    <Overlay onClose={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-md mx-4 mt-16 px-8 py-10 text-center">
        <div className="flex justify-center mb-4">
          <HtmlLogo />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-6">HTML Test</h2>
        <p className="text-slate-600 mb-6">
          Start the HTML Assessment to find your skill level and get your
          evaluation.
        </p>
        <div className="flex items-center justify-center gap-3 mb-8">
          <span className="bg-slate-100 text-slate-700 text-sm font-medium px-3 py-1.5 rounded-md">
            Time: 45-60 min
          </span>
          <span className="bg-slate-100 text-slate-700 text-sm font-medium px-3 py-1.5 rounded-md">
            Questions: About 60
          </span>
        </div>
        <button
          onClick={onStart}
          className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-md transition mb-3"
        >
          Start Test
        </button>
        <p className="text-xs text-slate-400">Test times vary by user.</p>
      </div>
    </Overlay>
  );
}

// Step 2: countdown modal
function CountdownStep({ onClose, onDone }) {
  const [count, setCount] = useState(3);

  useEffect(() => {
    if (count === 0) {
      onDone();
      return;
    }
    const t = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [count, onDone]);

  const circumference = 2 * Math.PI * 54;
  const progress = ((3 - count) / 3) * circumference;

  return (
    <Overlay onClose={onClose}>
      <div className="bg-white w-full max-w-md mx-4 mt-24 text-center">
        <h2 className="text-2xl font-bold text-slate-900 mb-6">
          HTML Assessment starts in
        </h2>
        <div className="relative w-32 h-32 mx-auto mb-4">
          <svg viewBox="0 0 120 120" className="w-32 h-32 -rotate-90">
            <circle cx="60" cy="60" r="54" fill="none" stroke="#E5E7EB" strokeWidth="4" />
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="#22C55E"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference - progress}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-3xl font-bold text-slate-900">
            {count}
          </span>
        </div>
        <p className="text-slate-500">Get ready...</p>
      </div>
    </Overlay>
  );
}

function QuestionStep({ onClose, questions, mode, userId, onFinished }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const question = questions[index];
  const progressPct = questions.length ? Math.round(((index + 1) / questions.length) * 100) : 0;

  const toggle = (opt) =>
    setSelected((s) => (s.includes(opt) ? s.filter((o) => o !== opt) : [...s, opt]));

  const submitExam = async (finalAnswers) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/dashboard/exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, mode, answers: finalAnswers }),
      });
      const data = await res.json();
      setResult(data);
      onFinished && onFinished(data);
    } catch {
      // Keep the modal open with whatever we have; a retry button could be added here.
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnswer = () => {
    const nextAnswers = [...answers, { questionId: question.id, selected }];
    setAnswers(nextAnswers);
    setSelected([]);
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
    } else {
      submitExam(nextAnswers);
    }
  };

  if (result) {
    return (
      <Overlay onClose={onClose}>
        <div className="bg-white rounded-2xl w-full max-w-md mx-4 mt-16 px-8 py-10 text-center">
          <h2 className="text-2xl font-bold text-slate-900 mb-3">You're done!</h2>
          <p className="text-slate-600 mb-1">
            Score: {result.score}/{result.total} ({result.percent}%)
          </p>
          <p className="text-slate-900 font-semibold text-lg mb-6">Rank: {result.rank}</p>
          <button
            onClick={onClose}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-md transition"
          >
            Close
          </button>
        </div>
      </Overlay>
    );
  }

  if (!question) return null;

  return (
    <Overlay onClose={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-2xl mx-4 mt-10 px-10 py-8">
        <div className="flex items-center gap-3 mb-4">
          <svg viewBox="0 0 24 24" className="w-7 h-7">
            <path fill="#334155" d="M3 2l1.6 18L12 22l7.4-2L21 2H3z" />
          </svg>
          <h2 className="text-xl font-bold text-slate-900">HTML Assessment</h2>
        </div>
        <div className="h-1 bg-slate-100 rounded-full mb-8">
          <div className="h-1 bg-green-500 rounded-full" style={{ width: `${progressPct}%` }} />
        </div>

        <h3 className="font-semibold text-slate-900 mb-4">{question.prompt}</h3>

        <div className="flex flex-col gap-3 mb-4">
          {question.options.map((opt) => (
            <label
              key={opt}
              className="flex items-center gap-3 rounded-lg border border-slate-200 px-4 py-3.5 cursor-pointer hover:border-slate-300"
            >
              <input
                type="checkbox"
                checked={selected.includes(opt)}
                onChange={() => toggle(opt)}
                className="w-4 h-4 rounded border-slate-300"
              />
              <code className="text-slate-700 text-sm">{opt}</code>
            </label>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6 text-sm">
            {question.hint && <span className="text-blue-600">{question.hint}</span>}
            <button className="text-slate-400 hover:text-slate-600">Report an issue</button>
          </div>
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 font-semibold text-sm px-5 py-2.5 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50">
              <RotateCcw className="w-4 h-4" />
              Restart
            </button>
            <button
              disabled={selected.length === 0 || submitting}
              onClick={handleAnswer}
              className="flex items-center gap-2 font-semibold text-sm px-5 py-2.5 rounded-md bg-slate-100 text-slate-400 disabled:cursor-not-allowed enabled:bg-green-600 enabled:text-white enabled:hover:bg-green-700 transition"
            >
              {submitting ? "Submitting..." : "Answer"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </Overlay>
  );
}

export default function HtmlTestModal({ open, onClose, userId, mode = "skill-test", onFinished }) {
  const [step, setStep] = useState("intro"); // intro | countdown | question
  const [questions, setQuestions] = useState([]);

  useEffect(() => {
    if (!open) {
      setStep("intro");
      return;
    }
    fetch(`/api/dashboard/exam?userId=${encodeURIComponent(userId || "")}&mode=${mode}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => setQuestions(Array.isArray(data?.questions) ? data.questions : []))
      .catch(() => setQuestions([]));
  }, [open, userId, mode]);

  if (!open) return null;

  if (step === "intro") {
    return <IntroStep onClose={onClose} onStart={() => setStep("countdown")} />;
  }
  if (step === "countdown") {
    return <CountdownStep onClose={onClose} onDone={() => setStep("question")} />;
  }
  return (
    <QuestionStep
      onClose={onClose}
      questions={questions}
      mode={mode}
      userId={userId}
      onFinished={onFinished}
    />
  );
}