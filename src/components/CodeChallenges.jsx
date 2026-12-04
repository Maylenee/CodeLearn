import React, { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";

function SectionRow({ title, unlocked, onStart }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4">
      <div className="flex items-center gap-3">
        <CheckCircle2 className="w-5 h-5 text-slate-300" strokeWidth={1.75} />
        <span className="font-semibold text-slate-800">{title}</span>
      </div>
      {unlocked ? (
        <button
          onClick={onStart}
          className="text-sm font-semibold text-green-600 border border-green-500 rounded-md px-4 py-2 hover:bg-green-50 transition"
        >
          Start Challenge
        </button>
      ) : (
        <button
          disabled
          className="flex items-center gap-1.5 text-sm font-semibold text-indigo-400 border border-indigo-200 rounded-md px-4 py-2 cursor-not-allowed"
        >
          <Lock className="w-3.5 h-3.5" />
          Unlock Challenge
        </button>
      )}
    </div>
  );
}

export default function CodeChallenges({ userId, onStartChallenge = () => {}, onBack = () => {} }) {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetch(`/api/dashboard/challenges${userId ? `?userId=${encodeURIComponent(userId)}` : ""}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => {
        if (alive && Array.isArray(data?.sections) && data.sections.length) {
          setSections(data.sections);
        }
      })
      .catch(() => {
        // Keep the fallback static list if the API isn't reachable yet.
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [userId]);

  const completed = sections.filter((s) => s.done >= s.total).length;
  const totalChallenges = sections.reduce((acc, s) => acc + s.total, 0);
  const nextSection = sections.find((s) => s.unlocked && s.done < s.total) || sections[0];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-5xl mx-auto px-6 py-8">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-600 font-medium mb-6 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {/* Header card */}
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-8 py-8 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">HTML</h1>
            <p className="text-slate-500 mb-4">
              {completed}/{totalChallenges} challenges completed
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => onStartChallenge(nextSection)}
                className="bg-green-600 hover:bg-green-700 text-white font-semibold text-sm px-6 py-2.5 rounded-md transition"
              >
                Start
              </button>
              <span className="text-slate-500 text-sm">
                Next Challenge: {nextSection?.title}
              </span>
            </div>
          </div>

        </div>

        {/* Sections */}
        <div className="flex flex-col gap-6">
          {sections.map((s) => (
            <div key={s.slug || s.title}>
              <div className="flex items-baseline gap-2 mb-3">
                <h2 className="font-bold text-slate-900">{s.title}</h2>
                <span className="text-slate-400 text-sm">
                  {s.done} / {s.total}
                </span>
              </div>
              <SectionRow
                title={s.title}
                unlocked={s.unlocked}
                onStart={() => onStartChallenge(s)}
              />
            </div>
          ))}
        </div>

        {loading && (
          <p className="text-center text-sm text-slate-400 mt-6">Loading your progress…</p>
        )}
      </div>
    </div>
  );
}
