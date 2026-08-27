import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import AccountLayout from "../../components/layout/AccountLayout";
import OnboardingCarousel from "../../components/onboarding/OnboardingCarousel";
import { Clock, Info, Lock, Trophy, ArrowUp, ArrowDown } from "lucide-react";

const LEAGUE_TIERS = [
  "Wood", "Bronze", "Silver", "Gold", "Platinum", "Diamond", "Master", "Grandmaster",
];

function tierName(tier) {
  return LEAGUE_TIERS[Number(tier) || 0] || "Wood";
}

async function fetchLeague(userId) {
  const q = userId ? `?userId=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/dashboard/league${q}`);
  if (!res.ok) throw new Error(`/api/dashboard/league ${res.status}`);
  return res.json();
}

async function saveProfile(payload) {
  await fetch("/api/dashboard/profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

// Avatar di league pakai PNG hewan (sama dengan profil) lewat <Avatar/>.
import { Avatar } from "../../components/avatar/Avatar";

/* ------------------------------------------------------------------ */
/* Shared bits                                                        */
/* ------------------------------------------------------------------ */

function TabButton({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-lg text-[15px] font-semibold transition-colors ${
        active ? "bg-green-100 text-green-700" : "text-slate-500 hover:text-slate-700"
      }`}
    >
      {label}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Weekly League view                                                 */
/* ------------------------------------------------------------------ */

function LeagueAvatar({ name, isYou, avatarStyle, avatarUrl, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-9 h-9 rounded-full overflow-hidden shrink-0 ${
        isYou ? "ring-2 ring-green-500" : "ring-1 ring-slate-200"
      }`}
    >
      <Avatar style={avatarStyle || "cat"} url={avatarUrl || null} size={36} />
    </button>
  );
}

function WeeklyLeagueView({ rows = [], currentUser, leagueName, onOpenProfile }) {
  const data = rows.length ? rows : [];
  return (
    <>
      {/* League milik user (nama unik, dari DB) */}
      <div className="flex items-center justify-center mb-3">
        <div className="flex flex-col items-center gap-2">
          <div className="w-24 h-24 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 flex items-center justify-center text-4xl shadow-inner">
            🏆
          </div>
          <span className="text-[15px] font-semibold text-slate-900">
            {leagueName || "Your League"}
          </span>
        </div>
      </div>

      <p className="text-center text-slate-500 text-[14px] mb-1">
        Top 5 advance to the next league
      </p>
      <div className="flex items-center justify-center gap-1.5 text-slate-400 text-[13px] mb-8">
        <Clock className="w-3.5 h-3.5" />
        <span>This week</span>
      </div>

      {/* Ranked list */}
      <div className="max-w-4xl mx-auto space-y-2">
        {data.length === 0 && (
          <p className="text-center text-slate-400 text-[14px] py-12">
            No activity yet this week. Earn XP to climb the league!
          </p>
        )}
        {data.map((row) => {
          const inPromotion = row.rank <= 5 && data.length > 5;
          const showDemotionDivider = row.rank === 16 && data.length >= 16;

          return (
            <React.Fragment key={row.userId || row.rank}>
              {showDemotionDivider && (
                <div className="flex items-center justify-center gap-2 bg-slate-100 text-slate-500 text-[13px] font-semibold rounded-md py-2 my-3">
                  <ArrowDown className="w-3.5 h-3.5" /> Demotion Zone{" "}
                  <ArrowDown className="w-3.5 h-3.5" />
                </div>
              )}

              <div
                className={`flex items-center gap-4 rounded-lg px-4 py-3 border ${
                  row.isCurrentUser
                    ? "bg-green-50 border-green-100"
                    : inPromotion
                      ? "border-amber-200 bg-amber-50/40"
                      : "border-slate-100"
                }`}
              >
                <span className="w-4 text-[14px] text-slate-400 shrink-0">{row.rank}</span>
                <LeagueAvatar
                  name={row.name}
                  isYou={row.isCurrentUser}
                  avatarStyle={row.avatarStyle}
                  avatarUrl={row.avatarUrl}
                  onClick={() => row.nickname && onOpenProfile?.(row.nickname)}
                />
                <button
                  type="button"
                  onClick={() => row.nickname && onOpenProfile?.(row.nickname)}
                  className="flex items-center gap-2 text-[15px] text-slate-800 flex-1 text-left hover:text-green-700"
                >
                  <span className="hover:underline">{row.name}</span>
                  <span className="flex items-center gap-1 text-[10px] font-medium text-slate-400 border border-slate-200 rounded-full px-2 py-0.5">
                    <img
                      src={`/rank/${tierName(row.leagueTier).toLowerCase()}.png`}
                      alt={tierName(row.leagueTier)}
                      className="w-3.5 h-3.5 object-contain"
                    />
                    {tierName(row.leagueTier)} League
                  </span>
                </button>
                {inPromotion && (
                  <span className="text-[11px] font-semibold text-amber-600 bg-amber-100 px-2 py-0.5 rounded">
                    Promote
                  </span>
                )}
                {row.isCurrentUser && (
                  <span className="bg-slate-100 text-slate-600 text-[12px] font-semibold px-2 py-0.5 rounded">
                    You
                  </span>
                )}
                <span className="text-[14px] text-slate-500 whitespace-nowrap">
                  {Number(row.weeklyXp || 0).toLocaleString()} XP
                </span>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {currentUser && (
        <div className="max-w-4xl mx-auto mt-4 flex items-center justify-center gap-2 bg-slate-50 border border-slate-100 rounded-lg py-3 text-[14px] text-slate-600">
          <Trophy className="w-4 h-4 text-amber-400" />
          Your rank: <span className="font-semibold text-slate-800">#{currentUser.rank}</span>
          <span className="text-slate-400">·</span>
          {Number(currentUser.weeklyXp || 0).toLocaleString()} XP this week
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Hall of Fame view (data REAL dari API)                            */
/* ------------------------------------------------------------------ */

function HallOfFameSection({ section, onOpenProfile, currentNickname }) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 overflow-hidden mb-5">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-100">
        <span className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center text-[13px]">
          {section.icon}
        </span>
        <h3 className="text-[15px] font-semibold text-slate-900">{section.title}</h3>
        <Info className="w-3.5 h-3.5 text-slate-300" />
      </div>
      <div>
        {section.entries.length === 0 && (
          <p className="px-5 py-4 text-[13px] text-slate-400">
            Belum ada data — mulai belajar untuk masuk daftar ini.
          </p>
        )}
        {section.entries.map((entry) => (
          <div
            key={entry.rank}
            className="flex items-center gap-4 px-5 py-3 border-b last:border-b-0 border-slate-50"
          >
            <span className="w-4 text-[14px] text-slate-400 shrink-0">{entry.rank}</span>
            <span className="w-9 h-9 rounded-full overflow-hidden shrink-0 ring-1 ring-slate-200">
              <Avatar style={entry.avatarStyle || "cat"} size={36} />
            </span>
            <button
              type="button"
              onClick={() => entry.nickname && onOpenProfile?.(entry.nickname)}
              className="flex items-center gap-2 text-[15px] text-slate-800 hover:text-green-700"
            >
               <span className="hover:underline">{entry.name}</span>
            </button>
              <span className="flex-1" />
              <span className="text-[14px] text-slate-500 whitespace-nowrap">
                {entry.value.toLocaleString()}
                {section.unit ? ` ${section.unit}` : ""}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
}

function HallOfFameView({ sections = [], onOpenProfile, currentNickname }) {
  return (
    <>
      <div className="flex flex-col items-center text-center mb-8">
        <Trophy className="w-14 h-14 text-amber-400 mb-3" />
        <h2 className="text-[26px] font-bold text-slate-900 mb-2">Hall of Fame</h2>
        <p className="text-[14px] text-slate-500 max-w-md">
          The Hall of Fame highlights standout learners across weeks — whether you've
          climbed fast, finished strong, or kept showing up.
        </p>
      </div>

      <div className="max-w-4xl mx-auto">
        {sections.length === 0 && (
          <p className="text-center text-slate-400 text-[14px] py-12">
            Belum ada data Hall of Fame.
          </p>
        )}
        {sections.map((section) => (
          <HallOfFameSection key={section.key} section={section} onOpenProfile={onOpenProfile} currentNickname={currentNickname} />
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function LeaguePage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("weekly"); // "weekly" | "hall-of-fame"
  const [onboarded, setOnboarded] = useState(
    () => localStorage.getItem("codelearn_onboarded") === "1"
  );
  const [league, setLeague] = useState(null);

  const userId = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("codelearn_user") || "null")?.id || null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    fetchLeague(userId)
      .then((d) => alive && setLeague(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [userId]);

  // Bila user sudah punya nickname (sudah onboarding sebelumnya), langsung tampilkan league.
  useEffect(() => {
    if (league?.currentUser?.nickname && !onboarded) {
      setOnboarded(true);
      try {
        localStorage.setItem("codelearn_onboarded", "1");
      } catch {}
    }
  }, [league, onboarded]);

  const handleOnboard = async (data) => {
    if (userId) {
      try {
        await saveProfile({
          userId,
          nickname: data.nickname,
          avatarStyle: data.avatarStyle,
          topicsOfInterest: data.topics || [],
        });
      } catch {
        // abaikan error jaringan — tetap lanjutkan ke league
      }
    }
    try {
      localStorage.setItem("codelearn_onboarded", "1");
    } catch {}
    setOnboarded(true);
    fetchLeague(userId)
      .then(setLeague)
      .catch(() => {});
  };

  const leagueName =
    league?.currentUser?.leagueName || league?.currentUser?.nickname
      ? league?.currentUser?.leagueName
      : null;

  return (
    <AccountLayout active="League">
      <div className="max-w-5xl mx-auto pt-6 pb-10 px-4">
        {!onboarded ? (
          <OnboardingCarousel embedded onFinish={handleOnboard} />
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <div className="inline-flex bg-slate-50 rounded-xl p-1">
                <TabButton
                  label="Weekly League"
                  active={tab === "weekly"}
                  onClick={() => setTab("weekly")}
                />
                <TabButton
                  label="Hall of Fame"
                  active={tab === "hall-of-fame"}
                  onClick={() => setTab("hall-of-fame")}
                />
              </div>
              <a href="#" className="text-[14px] font-semibold text-green-600 hover:text-green-700">
                League Explained
              </a>
            </div>

            {tab === "weekly" ? (
              <WeeklyLeagueView
                rows={league?.leaderboard || []}
                currentUser={league?.currentUser}
                leagueName={leagueName}
                onOpenProfile={(n) => navigate(`/u/${encodeURIComponent(n)}`)}
              />
            ) : (
              <HallOfFameView
                sections={league?.hallOfFame || []}
                onOpenProfile={(n) => navigate(`/u/${encodeURIComponent(n)}`)}
                currentNickname={league?.currentUser?.nickname}
              />
            )}
          </>
        )}
      </div>
    </AccountLayout>
  );
}
