import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import AccountLayout from "../../components/layout/AccountLayout";
async function fetchDashboard(userId) {
  const res = await fetch(`/api/dashboard?userId=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(`/api/dashboard ${res.status}`);
  return res.json();
}

async function fetchLeague(userId) {
  const q = userId ? `?userId=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/dashboard/league${q}`);
  if (!res.ok) throw new Error(`/api/dashboard/league ${res.status}`);
  return res.json();
}
import { TrackIcon } from "../../components/common/TrackIcon";
import { Avatar } from "../../components/avatar/Avatar";
import { AVATAR_BASES } from "../../components/avatar/avatars";
import { broadcastAuth, AUTH_EVENT } from "../../auth";
import { BookOpen, PenTool, Puzzle, GraduationCap, BarChart2, ChevronRight, RotateCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import CodeChallenges from "../../components/CodeChallenges";
import ChallengeCodeEditor from "../../components/ChallengeCodeEditor";
import TestAndExam from "../../components/TestAndExam";
import HtmlTestModal from "../../components/HtmlTestModal";

const WD = ["S", "M", "T", "W", "T", "F", "S"];

function AccessibilityIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="7.5" r="1.4" fill="currentColor" stroke="none" />
      <path
        d="M6 9.5c2 .8 4 1.1 6 1.1s4-.3 6-1.1M12 10.6v3l-2 6M12 13.6l2 6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronDown({ className = "" }) {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M6 9l6 6 6-6"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function StatChip({ value, label }) {
  return (
    <span className="text-[14px] text-slate-600">
      <span className="font-semibold text-slate-800">{value}</span> {label}
    </span>
  );
}

// Backend/API responses sometimes use different casing for these fields
// (avatarStyle vs avatar_style, nested under `avatar`, etc). Reading all the
// likely variants here means the selection ring stays correct even if the
// API shape doesn't exactly match what this component expects.
function normalizeAvatarStyle(user) {
  return (
    user?.avatarStyle ??
    user?.avatar_style ??
    user?.avatar?.style ??
    "cat"
  );
}

function normalizeAvatarUrl(user) {
  return (
    user?.avatarUrl ??
    user?.avatar_url ??
    user?.avatar?.url ??
    null
  );
}

function AvatarCard({ user, onChangeStyle }) {
  const style = normalizeAvatarStyle(user);
  const url = normalizeAvatarUrl(user);
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-6 flex flex-col items-center">
      <Avatar style={style} url={url} size={120} />
      <p className="mt-3 text-[15px] font-semibold text-slate-800">Your Avatar</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {AVATAR_BASES.map((b) => {
          const isActive = style === b.id && !url;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onChangeStyle(b.id)}
              aria-pressed={isActive}
              className={`rounded-full p-0.5 transition ${
                isActive
                  ? "ring-2 ring-green-500 ring-offset-2"
                  : "ring-1 ring-slate-200 hover:ring-slate-300"
              }`}
            >
              <Avatar style={b.id} size={36} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StreakCard({ streakCurrent = 0, streakWeek = [] }) {
  const today = new Date();
  const labels = streakWeek.map((_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (streakWeek.length - 1 - i));
    return WD[d.getDay()];
  });
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-6 flex flex-col">
      <div className="flex items-center gap-3 mb-1">
        <span className="text-3xl">🔥</span>
        <div>
          <p className="text-[15px] font-semibold text-slate-800">Current Streak</p>
          <p className="text-[22px] font-bold text-orange-500">
            {streakCurrent} <span className="text-[15px] font-medium text-slate-600">days</span>
          </p>
        </div>
      </div>
      <hr className="border-slate-100 my-4" />
      <div className="flex justify-between">
        {streakWeek.map((active, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <span className={`text-2xl ${active ? "" : "opacity-30 grayscale"}`}>🔥</span>
            <span
              className={`text-[12px] font-medium ${active ? "text-orange-500" : "text-slate-400"}`}
            >
              {labels[i]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function WeeklyLeagueCard({ weeklyXp = 0, highestXp = 0, breakoutXp = 0, leagueName }) {
  const pct = Math.min(100, Math.round((weeklyXp / 50) * 100));
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-6 flex flex-col items-center text-center">
      <div className="w-16 h-16 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center mb-3">
        <svg
          viewBox="0 0 24 24"
          className="w-8 h-8 text-slate-300"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <path d="M12 2l2.6 6.2L21 9l-5 4.5L17.5 20 12 16.7 6.5 20 8 13.5 3 9l6.4-.8L12 2z" />
        </svg>
      </div>
      <p className="text-[17px] font-bold text-slate-900 mb-2">Weekly League</p>
      {leagueName && (
        <p className="text-[12px] font-semibold text-violet-600 mb-1">{leagueName}</p>
      )}
      <p className="text-[13px] text-slate-500 mb-4">
        {weeklyXp >= 50 ? "You're in! Keep earning XP." : `Earn 50 XP to join the league.`}
      </p>
      <div className="w-full h-1.5 bg-slate-100 rounded-full mb-1.5 overflow-hidden">
        <div className="h-1.5 bg-violet-400 rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-[12px] text-slate-500 mb-4 self-end">{weeklyXp}/50XP</p>
      <div className="w-full flex items-center justify-between text-[11px] text-slate-400 mb-3">
        <span>Highest: {highestXp} XP</span>
        <span>Breakout: {breakoutXp} XP</span>
      </div>
      <Link
        to="/dashboard/league"
        className="w-full bg-violet-600 hover:bg-violet-700 text-white text-[14px] font-semibold px-5 py-2.5 rounded-md flex items-center justify-center gap-1.5"
      >
        ⚡ Go to League
      </Link>
    </div>
  );
}

function CircularProgress({ percent = 0, size = 44 }) {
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

function StatCard({ icon: Icon, title, percent, area, onClick }) {
  const clickable = typeof onClick === "function";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!clickable}
      style={{ gridArea: area }}
      className={`flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 transition text-left ${
        clickable ? "hover:border-slate-300 hover:shadow-sm cursor-pointer" : "cursor-default"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <Icon className="w-5 h-5 text-slate-700 shrink-0" strokeWidth={1.75} />
        <span className="font-semibold text-slate-800 truncate">{title}</span>
      </div>
      <CircularProgress percent={percent} size={44} />
    </button>
  );
}

function TopicPicker({ tracks = [], current, onSelect, onClose }) {
  const [filter, setFilter] = useState("");

  const filtered = tracks.filter((t) =>
    t.name.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg w-full max-w-[700px] mt-10 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-7 pt-6">
          <p className="text-green-600 text-[13px] font-bold tracking-wide">
            Pilih Topik
          </p>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-xl leading-none"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="px-7 pb-2 flex items-center justify-between">
          <p className="text-[12px] font-bold text-slate-500 tracking-wide">
            SEMUA TOPIK:
          </p>
          <div className="relative w-56">
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              type="text"
              placeholder="Filter..."
              className="w-full text-[13px] border border-slate-300 rounded-sm pl-3 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-green-600"
            />
            {filter && (
              <button
                onClick={() => setFilter("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <div className="px-7 pb-7 max-h-[420px] overflow-y-auto no-scrollbar">
          {filtered.length === 0 ? (
            <p className="text-center text-[14px] text-slate-400 py-8">
              Memuat topik…
            </p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {filtered.map((track) => {
                const isActive = track.slug === current;
                const coursePct = track.coursePct || 0;
                const exercisesPct = track.exercisesPct || 0;
                const examPct = track.examPct || 0;

                return (
                  <button
                    key={track.slug}
                    type="button"
                    onClick={() => onSelect(track.slug)}
                    className={`border rounded-lg p-4 flex flex-col items-center text-center cursor-pointer transition-colors ${
                      isActive
                        ? "border-green-500 bg-green-50"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <TrackIcon
                      slug={track.slug}
                      name={track.name}
                      color={track.color}
                      size={40}
                    />
                    <p className="text-[14px] font-bold text-slate-900 mt-2">
                      {track.name}
                    </p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap justify-center">
                      {coursePct > 0 && (
                        <span className="text-[11px] text-slate-500">
                          Course {coursePct}%
                        </span>
                      )}
                      {exercisesPct > 0 && (
                        <span className="text-[11px] text-slate-500">
                          Exercises {exercisesPct}%
                        </span>
                      )}
                      {examPct > 0 && (
                        <span className="text-[11px] text-slate-500">
                          Exam {examPct}%
                        </span>
                      )}
                      {coursePct === 0 &&
                        exercisesPct === 0 &&
                        examPct === 0 && (
                          <span className="text-[11px] text-slate-400">
                            Belum mulai
                          </span>
                        )}
                    </div>
                    {isActive && (
                      <span className="mt-2 text-[11px] font-semibold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">
                        Aktif
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MyLearningCard({ learning = [], user, onOpenChallenges, onOpenExam }) {
  const navigate = useNavigate();

  // Awalnya null — slug sebenarnya akan diisi setelah learning data
  // tersedia agar tidak overwrite localStorage dengan null saat refresh.
  const [selectedSlug, setSelectedSlug] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  // Simpan ke localStorage hanya jika ada slug valid.
  useEffect(() => {
    if (selectedSlug) {
      try {
        localStorage.setItem("codelearn_learning_slug", selectedSlug);
      } catch {}
    }
  }, [selectedSlug]);

  // Saat data learning selesai dimuat, ambil slug dari localStorage
  // (jika valid untuk topik ini) agar tidak reset ke HTML saat refresh.
  useEffect(() => {
    if (!learning.length) return;
    if (selectedSlug && learning.find((t) => t.slug === selectedSlug)) return;
    try {
      const stored = localStorage.getItem("codelearn_learning_slug");
      if (stored && learning.find((t) => t.slug === stored)) {
        setSelectedSlug(stored);
        return;
      }
    } catch {}
    setSelectedSlug(
      learning.find((t) => t.slug === "accessibility")?.slug ||
        learning.find((t) => t.percent > 0)?.slug ||
        learning[0]?.slug ||
        null
    );
  }, [learning]);

  const handleOpenExercises = (slug) => {
    navigate(`/learn/${slug}/exercises`);
  };

  const selected = learning.find((t) => t.slug === selectedSlug) || learning[0];

  if (!selected) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 p-8">
        <h2 className="text-[20px] font-bold text-slate-900 mb-5">My Learning</h2>
        <div className="flex flex-col items-center text-center py-8">
          <p className="text-[16px] font-semibold text-slate-800">
            You haven't started learning yet.
          </p>
          <p className="text-[14px] text-slate-500 mt-1 mb-4">
            Begin your first tutorial to start tracking your progress.
          </p>
          <Link
            to="/learn"
            className="bg-green-600 hover:bg-green-700 text-white text-[14px] font-semibold px-5 py-2.5 rounded-md"
          >
            Browse Tutorials
          </Link>
        </div>
      </div>
    );
  }

  const nextLesson = selected.nextLesson
    ? selected.nextLesson
    : selected.percent >= 100
      ? "Completed"
      : "Get started";

  const isStarted = selected.completedLessons > 0;
  const isCompleted = selected.percent >= 100;

  return (
    <section className="w-full max-w-5xl mx-auto rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <h2 className="text-xl font-bold text-slate-900 mb-6">My Learning</h2>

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
          <TrackIcon slug={selected.slug} name={selected.name} color={selected.color} size={56} className="mb-4" />
          <h3 className="text-2xl font-bold text-slate-900">{selected.name}</h3>
          <button
            onClick={() => setPickerOpen(true)}
            className="text-green-600 font-medium text-sm mt-1 hover:underline"
          >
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
              <div className="font-semibold text-slate-900 truncate">{selected.name} Tutorial</div>
              <div className="text-sm text-slate-500 truncate">Next up: {nextLesson}</div>
            </div>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <CircularProgress percent={selected.coursePct || 0} size={44} />
            <Link
              to={`/learn/${selected.slug}`}
              className={`flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white font-semibold text-sm px-5 py-2.5 rounded-md transition ${
                isCompleted ? "bg-slate-100 text-slate-500 cursor-default hover:bg-slate-100" : ""
              }`}
            >
              {isCompleted ? "Completed" : isStarted ? "Continue" : "Start"}
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* 2x2 stat cells */}
        <StatCard icon={PenTool} title="Exercises" percent={selected.exercisesPct || 0} area="ex" onClick={() => handleOpenExercises(selected.slug)} />
        <StatCard icon={Puzzle} title="Challenges" percent={0} area="ch" onClick={onOpenChallenges} />
        <StatCard icon={GraduationCap} title="Course" percent={selected.coursePct || 0} area="course" />
        <StatCard
          icon={BarChart2}
          title="Test & Exam"
          percent={selected.examPct || 0}
          area="test"
          onClick={onOpenExam}
        />
      </div>

      {pickerOpen && (
        <TopicPicker
          tracks={learning}
          current={selectedSlug}
          onSelect={(slug) => {
            setSelectedSlug(slug);
            setPickerOpen(false);
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </section>
  );
}

function CodingWorkspaceCard() {
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-8 flex items-center justify-between">
      <h2 className="text-[20px] font-bold text-slate-900">Coding Workspace</h2>
      <button className="border border-slate-300 hover:bg-slate-50 text-[14px] font-semibold text-slate-800 px-5 py-2.5 rounded-md flex items-center gap-1.5">
        + Create Space
      </button>
    </div>
  );
}

export default function DashboardPage() {
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("codelearn_user") || "null");
    } catch {
      return null;
    }
  });
  const userId = user?.id || null;
  const [data, setData] = useState(null);
  const [leagueData, setLeagueData] = useState(null);

  // Which panel is showing inside the dashboard. Switching this never leaves
  // the /dashboard route — it just swaps the main content area.
  const [view, setView] = useState("home"); // home | challenges | challenge-editor | exam
  const [activeChallenge, setActiveChallenge] = useState(null);
  const [testModal, setTestModal] = useState({ open: false, mode: "skill-test" });

  useEffect(() => {
    if (!userId) return;
    let alive = true;

    const loadDash = () =>
      Promise.all([fetchDashboard(userId), fetchLeague(userId)])
        .then(([d, l]) => {
          if (!alive) return;
          // Read localStorage fresh on each fetch (handles cross-tab sync)
          let storedAvatarStyle = null;
          let storedAvatarUrl = null;
          try {
            const stored = JSON.parse(localStorage.getItem("codelearn_user") || "{}");
            storedAvatarStyle = stored?.avatarStyle || null;
            storedAvatarUrl = stored?.avatarUrl || null;
          } catch {}
          // Merge API data with localStorage avatar (localStorage wins for avatar)
          const merged = {
            ...d,
            user: {
              ...d.user,
              avatarStyle: storedAvatarStyle ?? d.user?.avatarStyle ?? d.user?.avatar_style ?? "cat",
              avatarUrl: storedAvatarUrl ?? d.user?.avatarUrl ?? d.user?.avatar_url ?? null
            }
          };
          setData(merged);
          setLeagueData(l);
        })
        .catch(() => {});

    // Initial load from localStorage for instant render
    try {
      const stored = JSON.parse(localStorage.getItem("codelearn_user") || "{}");
      if (stored?.avatarStyle) {
        setData((prev) => ({
          ...prev,
          user: { ...prev?.user, avatarStyle: stored.avatarStyle, avatarUrl: stored.avatarUrl || null }
        }));
      }
    } catch {}

    loadDash();

    const onAuth = () => loadDash();
    window.addEventListener(AUTH_EVENT, onAuth);
    return () => {
      alive = false;
      window.removeEventListener(AUTH_EVENT, onAuth);
    };
  }, [userId]);

  const firstName = data?.user?.firstName || user?.first_name || "";
  const stats = data?.stats;

  const changeStyle = async (id) => {
    if (!userId) return;
    try {
      await fetch("/api/dashboard/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, avatarStyle: id, avatarUrl: null }),
      });
      setData((d) => ({ ...d, user: { ...d.user, avatarStyle: id, avatarUrl: null } }));
      // Siarkan ke seluruh komponen (navbar, dll) agar avatar ikut berubah
      // secara realtime tanpa refresh.
      try {
        const stored = JSON.parse(localStorage.getItem("codelearn_user") || "{}");
        localStorage.setItem(
          "codelearn_user",
          JSON.stringify({ ...stored, avatarStyle: id, avatarUrl: null })
        );
      } catch {}
      broadcastAuth();
    } catch {}
  };
  const learning = data?.learning || [];

  // League data for the WeeklyLeagueCard — use actual weekly XP from the
  // league API, not total XP capped at 50.
  const currentUser = leagueData?.currentUser || null;
  const weeklyXp = currentUser?.weeklyXp || 0;
  const leagueName = currentUser?.leagueName || null;

  // Highest weekly XP among all users (for "highest" display).
  const leaderboard = leagueData?.leaderboard || [];
  const highestXp =
    leaderboard.length > 0
      ? Math.max(...leaderboard.map((r) => Number(r.weeklyXp) || 0))
      : 0;

  // Breakout stars = same as highest weekly XP (top performers this week).
  const breakoutXp = highestXp;

  const rightExtras = (
    <>
      <button className="hidden sm:flex items-center gap-2 border border-slate-200 rounded-full pl-2 pr-3 py-1.5 text-[14px] font-medium text-slate-700 hover:bg-slate-50">
        <span className="w-6 h-6 rounded-full bg-blue-700 flex items-center justify-center">
          <AccessibilityIcon className="w-4 h-4 text-white" />
        </span>
        Accessibility
        <ChevronDown />
      </button>
      <a
        href="#"
        className="hidden sm:inline text-[14px] font-medium text-slate-700 hover:text-slate-900"
      >
        Pricing
      </a>
    </>
  );

  // --- Challenges panel (list of sections) ---
  if (view === "challenges") {
    return (
      <AccountLayout active="Dashboard" rightExtras={rightExtras}>
        <CodeChallenges
          userId={userId}
          onBack={() => setView("home")}
          onStartChallenge={(section) => {
            setActiveChallenge(section);
            setView("challenge-editor");
          }}
        />
      </AccountLayout>
    );
  }

  // --- Challenge code editor for a single section ---
  if (view === "challenge-editor") {
    return (
      <AccountLayout active="Dashboard" rightExtras={rightExtras}>
        <ChallengeCodeEditor
          userId={userId}
          challenge={activeChallenge}
          onBack={() => setView("challenges")}
        />
      </AccountLayout>
    );
  }

  // --- Test & Exam panel ---
  if (view === "exam") {
    return (
      <AccountLayout active="Dashboard" rightExtras={rightExtras}>
        <TestAndExam
          userId={userId}
          onBack={() => setView("home")}
          onTakeTest={(mode) => setTestModal({ open: true, mode })}
        />
        <HtmlTestModal
          open={testModal.open}
          mode={testModal.mode}
          userId={userId}
          onClose={() => setTestModal((m) => ({ ...m, open: false }))}
          onFinished={() => {
            // Refresh dashboard stats/rank in the background after a submission.
            if (userId) fetchDashboard(userId).then(setData).catch(() => {});
          }}
        />
      </AccountLayout>
    );
  }

  // --- Default dashboard home ---
  return (
    <AccountLayout active="Dashboard" rightExtras={rightExtras}>
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-[24px] font-bold text-slate-900">Hi, {firstName || "there"}!</h1>
        </div>
        <div className="flex items-center gap-5 flex-wrap text-[14px]">
          <span className="font-semibold text-slate-800">Your Stats:</span>
          <StatChip value={stats?.total_xp ?? 0} label="Total XP" />
          <StatChip value={stats?.lessons_done ?? 0} label="Lessons" />
          <StatChip value={stats?.exercises_done ?? 0} label="Exercises" />
          <StatChip value={stats?.quizzes_done ?? 0} label="Quizzes" />
          <StatChip value={stats?.challenges_done ?? 0} label="Challenges" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <AvatarCard user={data?.user} onChangeStyle={changeStyle} />
        <StreakCard
          streakCurrent={stats?.streak_current ?? 0}
          streakWeek={data?.streakWeek || []}
        />
        <WeeklyLeagueCard
          weeklyXp={weeklyXp}
          highestXp={highestXp}
          breakoutXp={breakoutXp}
          leagueName={leagueName}
        />
      </div>

      <div className="mb-6">
        <MyLearningCard
          learning={learning}
          user={data?.user}
          onOpenChallenges={() => setView("challenges")}
          onOpenExam={() => setView("exam")}
        />
      </div>

      <CodingWorkspaceCard />
    </AccountLayout>
  );
}