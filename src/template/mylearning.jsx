import React from "react";
import { BookOpen, PenTool, Puzzle, GraduationCap, BarChart2, ChevronRight } from "lucide-react";

function CircularProgress({ percent = 0, size = 56 }) {
  const stroke = 5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#E5E7EB" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#22C55E"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-slate-700">
        {percent}%
      </span>
    </div>
  );
}

function StatCard({ icon: Icon, title, percent, area }) {
  return (
    <div
      style={{ gridArea: area }}
      className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 hover:border-slate-300 hover:shadow-sm transition"
    >
      <div className="flex items-center gap-3 min-w-0">
        <Icon className="w-5 h-5 text-slate-700 shrink-0" strokeWidth={1.75} />
        <span className="font-semibold text-slate-800 truncate">{title}</span>
      </div>
      <CircularProgress percent={percent} size={44} />
    </div>
  );
}

export default function MyLearning() {
  return (
    <section className="w-full max-w-5xl mx-auto rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <h2 className="text-xl font-bold text-slate-900 mb-6">My Learning</h2>

      {/* Bento grid: left lang card spans all rows, tutorial spans top row, 4 stat cards fill a 2x2 below it */}
      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns: "280px 1fr 1fr",
          gridTemplateRows: "auto auto auto",
          gridTemplateAreas: `
            "lang tutorial tutorial"
            "lang ex       ch"
            "lang course   test"
          `,
        }}
      >
        {/* Left: language card, spans full height */}
        <div
          style={{ gridArea: "lang" }}
          className="rounded-xl border border-slate-200 flex flex-col items-center justify-center py-8 px-6 text-center"
        >
          <div className="w-24 h-24 rounded-lg bg-[#E44D26] flex items-center justify-center mb-4">
            <span className="text-white font-bold text-4xl leading-none">5</span>
          </div>
          <h3 className="text-2xl font-bold text-slate-900">HTML</h3>
          <button className="text-green-600 font-medium text-sm mt-1 hover:underline">
            Change
          </button>
          <div className="flex items-center gap-1.5 text-slate-500 text-sm mt-3">
            <BarChart2 className="w-4 h-4" strokeWidth={1.75} />
            <span>Beginner level</span>
          </div>
        </div>

        {/* Featured tutorial card, spans both right columns */}
        <div
          style={{ gridArea: "tutorial" }}
          className="flex items-center justify-between rounded-xl border-2 border-green-500 bg-white px-5 py-4"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-md bg-green-50 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-slate-700" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-slate-900 truncate">HTML Tutorial</div>
              <div className="text-sm text-slate-500 truncate">Next up: Home</div>
            </div>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <CircularProgress percent={0} size={44} />
            <button className="flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white font-semibold text-sm px-5 py-2.5 rounded-md transition">
              Start
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2x2 stat cells */}
        <StatCard icon={PenTool} title="Exercises" percent={0} area="ex" />
        <StatCard icon={Puzzle} title="Challenges" percent={0} area="ch" />
        <StatCard icon={GraduationCap} title="Course" percent={0} area="course" />
        <StatCard icon={BarChart2} title="Test & Exam" percent={0} area="test" />
      </div>
    </section>
  );
}