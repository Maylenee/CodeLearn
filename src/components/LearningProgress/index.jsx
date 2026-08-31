import { useEffect, useRef, useState } from "react";
import { useCurrentUser, openSignIn, PROGRESS_EVENT, AUTH_EVENT, broadcastAuth } from "../../auth";
import { Avatar } from "../avatar/Avatar";

async function fetchDashboard(userId) {
  const res = await fetch(`/api/dashboard?userId=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(`/api/dashboard ${res.status}`);
  return res.json();
}

function LockIcon() {
  return (
    <svg width="16" height="21" viewBox="0 0 16 21" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M12.6667 9.83301H3.33333C2.59695 9.83301 2 10.43 2 11.1663V15.833C2 16.5694 2.59695 17.1664 3.33333 17.1664H12.6667C13.403 17.1664 14 16.5694 14 15.833V11.1663C14 10.43 13.403 9.83301 12.6667 9.83301Z"
        stroke="currentColor"
        strokeWidth="1.33333"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.66675 9.83301V7.16635C4.66675 6.28229 5.01794 5.43445 5.64306 4.80932C6.26818 4.1842 7.11602 3.83301 8.00008 3.83301C8.88413 3.83301 9.73198 4.1842 10.3571 4.80932C10.9822 5.43445 11.3334 6.28229 11.3334 7.16635V9.83301"
        stroke="currentColor"
        strokeWidth="1.33333"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Tracks a numeric value and, whenever it goes UP after the first real
// (post-load) reading, returns:
//  - a short-lived list of "+N" pops to render (they animate up + fade, then
//    remove themselves)
//  - a bumpKey that changes on every gain, so re-keying the number span
//    replays a quick scale "bump" instead of just silently updating.
// `ready` gates this so the jump from the initial 0 -> real value on first
// load never triggers a fake "+340" style pop.
function useAnimatedGain(value, ready) {
  const prevRef = useRef(null);
  const [pops, setPops] = useState([]);
  const [bumpKey, setBumpKey] = useState(0);

  useEffect(() => {
    if (!ready) return;
    const prev = prevRef.current;
    prevRef.current = value;

    if (prev === null || typeof value !== "number" || typeof prev !== "number") return;
    if (value <= prev) return;

    const delta = value - prev;
    const id = `${Date.now()}-${Math.random()}`;
    setPops((p) => [...p, { id, delta }]);
    setBumpKey((k) => k + 1);

    const timer = setTimeout(() => {
      setPops((p) => p.filter((x) => x.id !== id));
    }, 950);
    return () => clearTimeout(timer);
  }, [value, ready]);

  return { pops, bumpKey };
}

function GainPops({ pops, colorClass }) {
  if (!pops.length) return null;
  return (
    <>
      {pops.map((p) => (
        <span
          key={p.id}
          className={`lp-pop absolute left-1/2 -top-1 text-[11px] font-bold ${colorClass}`}
        >
          +{p.delta}
        </span>
      ))}
    </>
  );
}

export default function LearningProgress({ className = "", showBar = true }) {
  const user = useCurrentUser();
  const [dash, setDash] = useState(null);
  const [scrollPct, setScrollPct] = useState(0);
  // Peak tertinggi yang pernah dicapai — agar bar tidak reset ke bawah
  // setelah menyentuh 100% (atau nilai maksimum) walau user scroll ke atas.
  const peakRef = useRef(0);

  // Isi progress bar mengikuti posisi scroll halaman (seperti di CodeLearn).
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = document.documentElement;
        const max = el.scrollHeight - el.clientHeight;
        const pct = max > 0 ? Math.min(100, Math.max(0, (el.scrollTop / max) * 100)) : 0;
        peakRef.current = Math.max(peakRef.current, pct);
        setScrollPct(pct);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Bar menampilkan nilai maksimum (peak) supaya tidak mundur saat scroll ke atas.
  const displayedPct = Math.max(scrollPct, peakRef.current);

  useEffect(() => {
    if (!user?.id) {
      setDash(null);
      return;
    }
    let alive = true;
    const loadDash = () =>
      fetchDashboard(user.id)
        .then((d) => {
          if (alive) setDash(d);
        })
        .catch(() => {});

    const loadFromLocalStorage = () => {
      try {
        const stored = JSON.parse(localStorage.getItem("codelearn_user") || "{}");
        if (stored?.avatarStyle && !dash) {
          setDash((prev) => {
            if (!prev?.user) return prev;
            return { ...prev, user: { ...prev.user, avatarStyle: stored.avatarStyle } };
          });
        }
      } catch {}
    };

    loadFromLocalStorage();

    loadDash();

    // Refresh saat progres dicatat (user scroll/tuntaskan lesson) supaya
    // XP & streak yang tampil SELALU real (sesuai DB), ala w3schools.
    const onProgress = () => loadDash();
    const onAuth = () => {
      loadFromLocalStorage();
      loadDash();
    };
    window.addEventListener(PROGRESS_EVENT, onProgress);
    window.addEventListener(AUTH_EVENT, onAuth);
    return () => {
      alive = false;
      window.removeEventListener(PROGRESS_EVENT, onProgress);
      window.removeEventListener(AUTH_EVENT, onAuth);
    };
  }, [user?.id]);

  const bar = (
    <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
      <div
        className="h-full bg-emerald-500 rounded-full transition-[width] duration-150"
        style={{ width: `${displayedPct}%` }}
      />
    </div>
  );

  const xp = dash?.stats?.total_xp ?? 0;
  const streak = dash?.stats?.streak_current ?? 0;
  const ready = !!dash;

  const { pops: xpPops, bumpKey: xpBumpKey } = useAnimatedGain(xp, ready);
  const { pops: streakPops, bumpKey: streakBumpKey } = useAnimatedGain(streak, ready);

  const lpStyles = (
    <style>{`
      @keyframes lp-float-up {
        0% { opacity: 0; transform: translate(-50%, 2px) scale(0.85); }
        15% { opacity: 1; transform: translate(-50%, -2px) scale(1); }
        70% { opacity: 1; transform: translate(-50%, -14px) scale(1); }
        100% { opacity: 0; transform: translate(-50%, -24px) scale(0.92); }
      }
      .lp-pop {
        animation: lp-float-up 0.95s ease-out forwards;
        pointer-events: none;
        white-space: nowrap;
      }
      @keyframes lp-bump {
        0% { transform: scale(1); }
        35% { transform: scale(1.3); }
        100% { transform: scale(1); }
      }
      .lp-bump {
        display: inline-block;
        animation: lp-bump 0.4s ease-out;
      }
    `}</style>
  );

  // LOGGED OUT — bar isi ikut scroll + tombol lock "Sign in to track progress"
  if (!user) {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        {showBar && bar}
        <button
          type="button"
          onClick={openSignIn}
          className="bs-compact-bar -lock group relative flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-500 hover:border-emerald-300 hover:text-emerald-600"
        >
          <span className="text-slate-400 group-hover:text-emerald-500">
            <LockIcon />
          </span>
          <span>Sign in to track progress</span>
          <span
            role="tooltip"
            className="pointer-events-none absolute left-1/2 top-full z-10 mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-slate-800 px-2 py-1 text-[11px] text-white group-hover:block"
          >
            Start free trial to track your progress
          </span>
        </button>
      </div>
    );
  }

  // LOGGED IN — bar isi ikut scroll + avatar + XP animasi + 🔥 streak animasi
  const displayName =
    dash?.user?.displayName || user?.full_name || user?.email || "Member";
  let avatarStyle = dash?.user?.avatarStyle || dash?.user?.avatar_style;
  if (!avatarStyle) {
    try {
      const stored = JSON.parse(localStorage.getItem("codelearn_user") || "{}");
      avatarStyle = stored.avatarStyle || stored.avatar_style;
    } catch {}
  }
  avatarStyle = avatarStyle || "cat";

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {lpStyles}
      {showBar && bar}
      <div className="bs-compact-bar -link flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2 py-1">
        <div className="-avatar" aria-label="Your profile">
          <Avatar style={avatarStyle} size={28} />
        </div>
        <div className="-meta flex items-center gap-1 text-xs">
          <span className="-xp relative inline-flex items-center gap-1 text-slate-600" aria-label="Experience points">
            XP{" "}
            <span key={`xp-${xpBumpKey}`} className="-val lp-bump font-semibold text-slate-800">
              {xp}
            </span>
            <GainPops pops={xpPops} colorClass="text-emerald-600" />
          </span>
          <span className="-sep text-slate-300">•</span>
          <span className="-streak relative inline-flex items-center gap-1 text-slate-600" aria-label="Learning streak">
            <span key={`streak-${streakBumpKey}`} className="lp-bump">
              🔥
            </span>
            <span className="-val">
              {streak} day{streak === 1 ? "" : "s"}
            </span>
            <GainPops pops={streakPops} colorClass="text-orange-500" />
          </span>
        </div>
      </div>
    </div>
  );
}