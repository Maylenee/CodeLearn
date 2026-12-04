import React, { useEffect, useState } from "react";
import { ArrowLeft, Award } from "lucide-react";

function RankGauge({ level = 1, total = 4 }) {
  const bars = Array.from({ length: total });
  return (
    <div className="flex items-end gap-1.5 h-10">
      {bars.map((_, i) => (
        <div
          key={i}
          className={`w-3 rounded-sm ${i < level ? "bg-green-500" : "bg-slate-200"}`}
          style={{ height: `${((i + 1) / total) * 100}%` }}
        />
      ))}
    </div>
  );
}

const RANK_LEVELS = ["Beginner", "Intermediate", "Advanced", "Professional"];

export default function TestAndExam({ userId, onTakeTest = () => {}, onBack = () => {} }) {
  const [rank, setRank] = useState("Beginner");

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    fetch(`/api/dashboard/exam?userId=${encodeURIComponent(userId)}&mode=skill-test`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => {
        if (alive && data?.rank) setRank(data.rank);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [userId]);

  const rankLevel = Math.max(1, RANK_LEVELS.indexOf(rank) + 1);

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

        {/* HTML Test card */}
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-8 py-8 mb-6">
          <div className="max-w-lg">
            <h1 className="text-2xl font-bold text-slate-900 mb-3">HTML Test</h1>
            <p className="text-slate-600 mb-4">
              Take a test to discover your HTML skill level. Get ranked from Beginner
              to Professional based on your performance.
            </p>
            <p className="text-slate-500 text-sm mb-5">Estimated time: 45–60 minutes</p>
            <button
              onClick={() => onTakeTest("skill-test")}
              className="bg-green-600 hover:bg-green-700 text-white font-semibold text-sm px-6 py-2.5 rounded-md transition"
            >
              Take test
            </button>
          </div>

          <div className="border border-slate-200 rounded-xl px-6 py-5 hidden md:block">
            <div className="flex items-center gap-2 text-green-600 text-sm font-medium mb-4">
              <Award className="w-4 h-4" />
              Take a test and unlock your personal rank
            </div>
            <p className="text-xs font-semibold text-slate-400 tracking-wide mb-1">
              YOUR RANK
            </p>
            <div className="flex items-end justify-between gap-6">
              <span className="text-2xl font-bold text-slate-900">{rank}</span>
              <RankGauge level={rankLevel} total={4} />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
