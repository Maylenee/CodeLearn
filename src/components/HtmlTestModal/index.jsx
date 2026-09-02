import React, { useState, useEffect, useCallback, useRef } from "react";
import { X, RotateCcw, ArrowRight, Loader2 } from "lucide-react";
import { TrackIcon } from "../common/TrackIcon";

function Overlay({ children, onClose }) {
  const [closing, setClosing] = useState(false);
  const [visible, setVisible] = useState(true);

  const handleClose = useCallback(() => {
    setClosing(true);
    setTimeout(() => {
      setVisible(false);
      onClose();
    }, 200);
  }, [onClose]);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 backdrop-blur-sm bg-black/20 flex items-start justify-center overflow-y-auto py-10 z-50 transition-all duration-200 ${
        closing ? "opacity-0" : "opacity-100"
      }`}
      style={{ backgroundColor: closing ? "transparent" : "rgba(0,0,0,0.2)" }}
    >
      <button
        onClick={handleClose}
        className="fixed top-6 right-6 text-slate-700 hover:text-slate-900 z-10 transition-transform duration-200 hover:scale-110"
      >
        <X className="w-6 h-6" />
      </button>
      {children}
    </div>
  );
}

function ModalCard({ children }) {
  return (
    <div className="animate-[modalFadeIn_0.3s_ease-out]">
      {children}
    </div>
  );
}

// Step 1: intro modal
function IntroStep({ onClose, onStart }) {
  return (
    <Overlay onClose={onClose}>
      <ModalCard>
        <div className="bg-white rounded-2xl w-full max-w-2xl mx-4 mt-16 px-10 py-10 text-center shadow-xl">
          <div className="flex justify-center mb-5">
            <TrackIcon slug="html" size={56} />
          </div>
          <h2 className="text-3xl font-bold text-slate-900 mb-3">HTML Test</h2>
          <p className="text-slate-600 mb-8 text-lg leading-relaxed">
            Start the HTML Assessment to find your skill level and get your
            evaluation.
          </p>
          <div className="flex items-center justify-center gap-4 mb-10">
            <span className="bg-slate-100 text-slate-700 text-sm font-medium px-4 py-2 rounded-lg">
              ⏱ Time: 45-60 min
            </span>
            <span className="bg-slate-100 text-slate-700 text-sm font-medium px-4 py-2 rounded-lg">
              ❓ About 60 Questions
            </span>
          </div>
          <button
            onClick={onStart}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3.5 rounded-lg transition text-lg shadow-lg hover:shadow-xl active:scale-[0.98]"
          >
            Start Test
          </button>
          <p className="text-xs text-slate-400 mt-4">Test times vary by user.</p>
        </div>
      </ModalCard>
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
      <ModalCard>
        <div className="bg-white w-full max-w-2xl mx-4 mt-24 text-center shadow-xl rounded-2xl p-10">
          <h2 className="text-2xl font-bold text-slate-900 mb-8">
            HTML Assessment starts in
          </h2>
          <div className="relative w-32 h-32 mx-auto mb-6">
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
                className="transition-all duration-1000 ease-in-out"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-4xl font-bold text-slate-900">
              {count}
            </span>
          </div>
          <p className="text-slate-500 text-lg">Get ready...</p>
        </div>
      </ModalCard>
    </Overlay>
  );
}

function QuestionStep({ onClose, questions, mode, userId, onFinished }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [timeLeft, setTimeLeft] = useState(2700);
  const timerRef = useRef(null);
  const answersRef = useRef(answers);
  const selectedRef = useRef(selected);

  useEffect(() => {
    answersRef.current = answers;
    selectedRef.current = selected;
  }, [answers, selected]);

  useEffect(() => {
    if (timeLeft <= 0) {
      const finalAnswers = answersRef.current;
      const totalQuestions = questions.length;
      if (finalAnswers.length >= totalQuestions) {
        if (timerRef.current) clearTimeout(timerRef.current);
        return;
      }
      submitExam(finalAnswers);
      return;
    }
    timerRef.current = setTimeout(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [timeLeft, questions.length, submitExam]);

  const question = questions[index];
  const timePercent = Math.round((timeLeft / 2700) * 100);
  const isLowTime = timeLeft <= 300 && timeLeft > 0;
  const isOutOfTime = timeLeft <= 0;

  const formatTime = (totalSec) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const toggle = (opt) =>
    setSelected((s) => (s.includes(opt) ? s.filter((o) => o !== opt) : [...s, opt]));

  const submitExam = useCallback(async (finalAnswers) => {
    if (timerRef.current) clearTimeout(timerRef.current);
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
      // Keep the modal open.
    } finally {
      setSubmitting(false);
    }
  }, [userId, mode, onFinished]);

  const handleNext = useCallback(() => {
    if (timeLeft <= 0) return;
    const nextAnswers = [...answersRef.current, { questionId: question.id, selected }];
    setAnswers(nextAnswers);
    setSelected([]);
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
    } else {
      submitExam(nextAnswers);
    }
  }, [index, selected, question, timeLeft, submitExam, questions.length]);

  if (result) {
    return (
      <Overlay onClose={onClose}>
        <ModalCard>
          <div className="bg-white rounded-2xl w-full max-w-2xl mx-4 mt-16 px-10 py-10 text-center shadow-xl">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-3xl font-bold text-slate-900 mb-3">You&#39;re done!</h2>
            <p className="text-slate-600 mb-2 text-lg">
              Score: <span className="font-bold text-slate-900">{result.score}</span>/{result.total} (<span className="font-bold text-slate-900">{result.percent}</span>%)
            </p>
            <p className="text-slate-900 font-semibold text-xl mb-8">Rank: {result.rank}</p>
            <button
              onClick={onClose}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3.5 rounded-lg transition text-lg shadow-lg hover:shadow-xl active:scale-[0.98]"
            >
              Close
            </button>
          </div>
        </ModalCard>
      </Overlay>
    );
  }

  if (!question) return null;

  return (
    <Overlay onClose={onClose}>
      <ModalCard>
        <div className={`bg-white rounded-2xl w-full max-w-3xl mx-4 mt-8 px-8 py-8 shadow-xl ${isOutOfTime ? "border-2 border-red-400" : ""}`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 24 24" className="w-7 h-7">
                <path fill="#334155" d="M3 2l1.6 18L12 22l7.4-2L21 2H3z" />
              </svg>
              <h2 className="text-xl font-bold text-slate-900">HTML Assessment</h2>
              <span className="ml-auto text-sm text-slate-500 font-medium">
                {index + 1} / {questions.length}
              </span>
            </div>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold ${
              isOutOfTime
                ? "bg-red-100 text-red-600 animate-pulse"
                : isLowTime
                  ? "bg-red-50 text-red-600"
                  : "bg-slate-100 text-slate-700"
            }`}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {formatTime(timeLeft)}
            </div>
          </div>
          <div className="h-2 bg-slate-100 rounded-full mb-8 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${timePercent}%`,
                background: isOutOfTime
                  ? "#ef4444"
                  : isLowTime
                    ? "#f87171"
                    : "linear-gradient(to right, #4ade80, #22c55e)",
              }}
            />
          </div>

          <h3 className="font-semibold text-slate-900 text-lg mb-6 leading-relaxed">{question.prompt}</h3>

          <div className="flex flex-col gap-3 mb-8">
            {question.options.map((opt) => (
              <label
                key={opt}
                className="flex items-center gap-4 rounded-lg border border-slate-200 px-5 py-4 cursor-pointer hover:border-slate-300 hover:bg-slate-50 transition-all has-[:checked]:border-green-500 has-[:checked]:bg-green-50"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(opt)}
                  onChange={() => toggle(opt)}
                  className="w-5 h-5 rounded border-slate-300 text-green-600 focus:ring-green-500"
                />
                <code className="text-slate-700 text-sm">{opt}</code>
              </label>
            ))}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <div className="flex items-center gap-6 text-sm">
              {question.hint && <span className="text-blue-600">{question.hint}</span>}
              <button className="text-slate-400 hover:text-slate-600">Report an issue</button>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  if (timerRef.current) clearTimeout(timerRef.current);
                  onClose();
                }}
                className="flex items-center gap-2 font-semibold text-sm px-5 py-2.5 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 transition"
              >
                <RotateCcw className="w-4 h-4" />
                Restart
              </button>
              <button
                disabled={selected.length === 0 || submitting}
                onClick={handleNext}
                className="flex items-center gap-2 font-semibold text-sm px-6 py-2.5 rounded-md bg-slate-100 text-slate-400 disabled:cursor-not-allowed enabled:bg-green-600 enabled:text-white enabled:hover:bg-green-700 transition shadow-lg enabled:hover:shadow-xl enabled:active:scale-[0.98]"
              >
                {submitting ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</>
                ) : (
                  <>Answer <ArrowRight className="w-4 h-4" /></>
                )}
              </button>
            </div>
          </div>
        </div>
      </ModalCard>
    </Overlay>
  );
}

function LoadingSpinner({ onClose }) {
  return (
    <Overlay onClose={onClose}>
      <ModalCard>
        <div className="bg-white rounded-2xl w-full max-w-md mx-4 mt-24 px-8 py-12 text-center shadow-xl">
          <Loader2 className="w-10 h-10 text-green-600 animate-spin mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Loading Exam...</h2>
          <p className="text-slate-500 mb-6">Preparing your questions, please wait.</p>
          <div className="flex items-center justify-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="w-2.5 h-2.5 bg-green-500 rounded-full animate-bounce"
                style={{ animationDelay: `${i * 0.15}s`, animationDuration: "0.6s" }}
              />
            ))}
          </div>
        </div>
      </ModalCard>
    </Overlay>
  );
}

export default function HtmlTestModal({ open, onClose, userId, mode = "skill-test", onFinished }) {
  const [step, setStep] = useState("intro");
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open) {
      setStep("intro");
      setQuestions([]);
      setLoading(true);
      return;
    }
    setLoading(true);
    fetch(`/api/dashboard/exam?userId=${encodeURIComponent(userId || "")}&mode=${mode}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => setQuestions(Array.isArray(data?.questions) ? data.questions : []))
      .catch(() => setQuestions([]))
      .finally(() => setLoading(false));
  }, [open, userId, mode]);

  if (!open) return null;

  if (loading) {
    return <LoadingSpinner onClose={onClose} />;
  }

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