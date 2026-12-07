import React, { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Avatar } from "./Avatar.jsx";
import SignInModal from "./SignInModal.jsx";
import SignUpModal from "./SignUpModal.jsx";
import AccountDropdownModal from "./AccountDropdownModal.jsx";
import { broadcastAuth, OPEN_SIGNIN_EVENT, AUTH_EVENT } from "../auth.js";

// Header gaya PMI: merek di kiri, menu berbingkai di tengah, akun di kanan.
const MENU = [
  { to: "/", label: "Belajar", end: true },
  { to: "/playground", label: "Playground" },
];

export default function Navbar({ right, minimal = false }) {
  const [showSignIn, setShowSignIn] = useState(false);
  const [showSignUp, setShowSignUp] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("codelearn_user") || "null");
    } catch {
      return null;
    }
  });
  // Inisialisasi langsung dari localStorage agar avatar tidak "berkedip" ke
  // gaya default setiap kali Navbar di-mount ulang saat pindah halaman.
  const [avatarStyle, setAvatarStyle] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("codelearn_user") || "{}")?.avatarStyle || "cat";
    } catch {
      return "cat";
    }
  });
  const [avatarUrl, setAvatarUrl] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("codelearn_user") || "{}")?.avatarUrl || null;
    } catch {
      return null;
    }
  });
  const navigate = useNavigate();

  // Ambil avatar (style hewan / foto kustom) dari DB agar sinkron dengan
  // perubahan di Dashboard maupun Profile.
  useEffect(() => {
    if (!user?.id) return;
    let alive = true;
    const load = () =>
      fetch(`/api/dashboard/profile?userId=${encodeURIComponent(user.id)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!alive || !d?.user) return;
          // Read localStorage fresh for cross-tab sync (localStorage wins for avatar)
          let stored = {};
          try {
            stored = JSON.parse(localStorage.getItem("codelearn_user") || "{}");
          } catch {}
          const resolvedStyle =
            stored?.avatarStyle ?? d.user.avatarStyle ?? d.user.avatar_style ?? "cat";
          const resolvedUrl =
            stored?.avatarUrl ?? d.user.avatarUrl ?? d.user.avatar_url ?? null;
          setAvatarStyle(resolvedStyle);
          setAvatarUrl(resolvedUrl);
          // Simpan hasil ke localStorage agar saat pindah halaman avatar bisa
          // dirender langsung tanpa menunggu fetch (tidak berkedip).
          try {
            localStorage.setItem(
              "codelearn_user",
              JSON.stringify({ ...stored, avatarStyle: resolvedStyle, avatarUrl: resolvedUrl })
            );
          } catch {}
        })
        .catch(() => {});
    load();
    const onAuth = () => load();
    const onStorage = (e) => {
      if (!e.key || e.key === "codelearn_user") load();
    };
    window.addEventListener(AUTH_EVENT, onAuth);
    window.addEventListener("storage", onStorage);
    return () => {
      alive = false;
      window.removeEventListener(AUTH_EVENT, onAuth);
      window.removeEventListener("storage", onStorage);
    };
  }, [user?.id]);

  const refreshUser = () => {
    try {
      setUser(JSON.parse(localStorage.getItem("codelearn_user") || "null"));
    } catch {}
  };
  useEffect(() => {
    window.addEventListener(AUTH_EVENT, refreshUser);
    return () => window.removeEventListener(AUTH_EVENT, refreshUser);
  }, []);

  useEffect(() => {
    const onOpen = () => setShowSignIn(true);
    window.addEventListener(OPEN_SIGNIN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SIGNIN_EVENT, onOpen);
  }, []);

  const handleLoggedIn = (u) => {
    setUser(u);
    try {
      localStorage.setItem("codelearn_user", JSON.stringify(u));
    } catch {}
    setShowSignIn(false);
    broadcastAuth();
    navigate("/dashboard");
  };

  const handleLogout = () => {
    setUser(null);
    setAccountOpen(false);
    try {
      localStorage.removeItem("codelearn_user");
    } catch {}
    broadcastAuth();
    navigate("/");
  };

  const handleAccountNavigate = (label) => {
    setAccountOpen(false);
    const map = {
      Dashboard: "/dashboard",
      "My Progress": "/dashboard/progress",
      League: "/dashboard/league",
      Bookmarks: "/dashboard/bookmarks",
      Certificates: "/dashboard/certificates",
      Profile: "/dashboard/profile",
    };
    if (map[label]) navigate(map[label]);
  };



  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-paper/90 backdrop-blur">
        <div
          className={
            minimal
              ? "flex h-16 w-full items-center"
              : "mx-auto flex h-16 max-w-[1180px] items-center gap-6 px-5"
          }
        >
          <NavLink
            to="/"
            className={minimal ? "flex w-60 shrink-0 items-center px-6" : "shrink-0"}
            aria-label="CodeLearn"
          >
            <img src="/logo.png" alt="CodeLearn Logo" className="h-6 w-auto" />
          </NavLink>

          {!minimal && (
          <nav className="no-scrollbar ml-auto flex min-w-0 items-center gap-1 overflow-x-auto" aria-label="Menu utama">
            {MENU.map((m) => (
              <NavLink
                key={m.to}
                to={m.to}
                end={m.end}
                className={({ isActive }) =>
                  `relative whitespace-nowrap px-3 py-5 text-sm font-medium transition-colors ${
                    isActive
                      ? "text-slate-900 after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-green-600"
                      : "text-slate-600 hover:text-slate-900"
                  }`
                }
              >
                {m.label}
              </NavLink>
            ))}
          </nav>
          )}

          <div className={`flex shrink-0 items-center gap-2 ${minimal ? "ml-auto px-6" : ""}`}>
            {right}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  className="h-9 w-9 overflow-hidden rounded-full ring-1 ring-slate-300 transition hover:ring-green-600"
                  title="Akun"
                >
                  <Avatar style={avatarStyle} url={avatarUrl} size={36} />
                </button>
                {accountOpen && (
                  <div className="absolute right-0 top-12 z-50">
                    <AccountDropdownModal
                      name={`${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email}
                      activeLabel=""
                      onNavigate={handleAccountNavigate}
                      onLogout={handleLogout}
                      onClose={() => setAccountOpen(false)}
                    />
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSignIn(true)}
                className="whitespace-nowrap rounded-full bg-green-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-green-800"
              >
                Masuk
              </button>
            )}
          </div>
        </div>
      </header>

      {showSignIn ? (
        <SignInModal
          onClose={() => setShowSignIn(false)}
          onSignUp={() => {
            setShowSignIn(false);
            setShowSignUp(true);
          }}
          onLoggedIn={handleLoggedIn}
        />
      ) : null}
      {showSignUp ? (
        <SignUpModal
          onClose={() => setShowSignUp(false)}
          onSignIn={() => {
            setShowSignUp(false);
            setShowSignIn(true);
          }}
          onRegistered={() => {
            setShowSignUp(false);
            setShowSignIn(true);
          }}
        />
      ) : null}
    </>
  );
}
