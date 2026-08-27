import React, { useEffect, useState } from "react";
import { Avatar } from "./avatar/Avatar";

const LEAGUE_TIERS = [
  "Wood", "Bronze", "Silver", "Gold", "Platinum", "Diamond", "Master", "Grandmaster",
];

function tierName(tier) {
  return LEAGUE_TIERS[Number(tier) || 0] || "Wood";
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 text-center">
      <div className="text-2xl font-bold text-slate-900">{value}</div>
      <div className="text-[12px] text-slate-500 mt-1">{label}</div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6">
      <h2 className="text-[16px] font-bold text-slate-900 mb-4">{title}</h2>
      {children}
    </div>
  );
}

// Template profil publik — ditampilkan sebagai satu halaman penuh.
export default function ProfilePreview({ nickname }) {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    if (!nickname) return;
    let alive = true;
    setStatus("loading");
    fetch(`/api/profile?nickname=${encodeURIComponent(nickname)}`)
      .then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e))))
      .then((d) => {
        if (!alive) return;
        setData(d.user);
        setStatus("ok");
      })
      .catch((e) => {
        if (!alive) return;
        setStatus("error");
        setData(e);
      });
    return () => {
      alive = false;
    };
  }, [nickname]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 bg-slate-50">
        Memuat profil…
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-slate-600 bg-slate-50">
        <p className="text-lg font-semibold">{data?.error || "Profil tidak tersedia."}</p>
      </div>
    );
  }

  const u = data;

  let meNick = null;
  try {
    meNick = JSON.parse(localStorage.getItem("codelearn_user") || "null")?.nickname || null;
  } catch {}
  const isMe = !!meNick && meNick.toLowerCase() === String(u.nickname).toLowerCase();

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="h-36 bg-gradient-to-r from-emerald-500 to-green-600" />
      <div className="max-w-5xl mx-auto px-4 -mt-14">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
          <div className="flex justify-center -mt-16">
            <div className="rounded-full ring-4 ring-white">
              <Avatar style={u.avatarStyle} url={u.avatarUrl} size={120} />
            </div>
          </div>
          <h1 className="mt-4 text-3xl font-bold text-slate-900 flex items-center justify-center gap-2">
            {u.displayName}
          </h1>
          <p className="text-sm text-slate-500">@{u.nickname}</p>
          <div className="mt-5 flex justify-center gap-10 text-slate-700">
            <div className="flex flex-col items-center">
              <div className="h-9 flex items-center justify-center">
                <span className="text-2xl font-bold">{u.totalXp}</span>
              </div>
              <div className="text-xs text-slate-500 mt-1">Total XP</div>
            </div>
            <div className="flex flex-col items-center">
              <div className="h-9 flex items-center justify-center">
                <span className="text-2xl font-bold">🔥 {u.streakCurrent}</span>
              </div>
              <div className="text-xs text-slate-500 mt-1">Current Streak</div>
            </div>
            <div className="flex flex-col items-center">
              <div className="h-9 flex items-center justify-center">
                <img
                  src={`/rank/${tierName(u.leagueTier).toLowerCase()}.png`}
                  alt={tierName(u.leagueTier)}
                  className="h-9 w-9 object-contain"
                />
              </div>
              <div className="text-xs text-slate-500 mt-1">League</div>
            </div>
          </div>
        </div>

        {/* Activity + Competition + League */}
        <div className="flex flex-col gap-6 mt-5">
          <Section title="Activity">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Stat label="Lessons" value={u.lessonsDone} />
              <Stat label="Exercises" value={u.exercisesDone} />
              <Stat label="Quizzes" value={u.quizzesDone} />
              <Stat label="Challenges" value={0} />
            </div>
          </Section>

          <Section title="Competition Performance">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Stat label="Top 3 Finishes" value={0} />
              <Stat label="League Promotions" value={0} />
              <Stat label="Current Streak" value={`🔥 ${u.streakCurrent}`} />
              <Stat
                label="League"
                value={
                  <img
                    src={`/rank/${tierName(u.leagueTier).toLowerCase()}.png`}
                    alt={tierName(u.leagueTier)}
                    className="w-10 h-10 mx-auto object-contain"
                  />
                }
              />
            </div>
          </Section>

          {/* League */}
          <Section title={`${tierName(u.leagueTier)} League Top 20`}>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center shrink-0">
                {u.leagueRank || "-"}
              </div>
              <img
                src={`/rank/${tierName(u.leagueTier).toLowerCase()}.png`}
                alt={tierName(u.leagueTier)}
                className="w-9 h-9 object-contain"
              />
              <Avatar style={u.avatarStyle} url={u.avatarUrl} size={40} />
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[15px] font-semibold text-slate-800 truncate">
                  {u.displayName}
                  {isMe && (
                    <span className="self-center text-[10px] font-semibold text-white bg-green-600 px-2 py-0.5 rounded-full">
                      You
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-500">@{u.nickname}</p>
              </div>
              <span className="ml-auto text-sm font-medium text-slate-500 whitespace-nowrap">
                {u.totalXp} XP
              </span>
            </div>
          </Section>
        </div>

        {/* Certificates */}
        {u.showCerts && u.certificates?.length > 0 && (
          <Section title="Certificates" >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {u.certificates.map((c, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"
                >
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
                    style={{ backgroundColor: c.color || "#10b981" }}
                  >
                    {c.trackName?.[0] || "?"}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">
                      {c.trackName} Certificate
                    </p>
                    <p className="text-xs text-slate-500">
                      Score {c.quizScore}% · {c.issuedAt?.slice(0, 10)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}
