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

export default function Navbar({ right }) {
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
  const [avatarStyle, setAvatarStyle] = useState("cat");
  const [avatarUrl, setAvatarUrl] = useState(null);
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
          let storedAvatarStyle = null;
          let storedAvatarUrl = null;
          try {
            const stored = JSON.parse(localStorage.getItem("codelearn_user") || "{}");
            storedAvatarStyle = stored?.avatarStyle || null;
            storedAvatarUrl = stored?.avatarUrl || null;
          } catch {}
          setAvatarStyle(storedAvatarStyle ?? d.user.avatarStyle ?? d.user.avatar_style ?? "cat");
          setAvatarUrl(storedAvatarUrl ?? d.user.avatarUrl ?? d.user.avatar_url ?? null);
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


  const loggedIn = Boolean(user);
  const menu = loggedIn ? [...MENU, { to: "/dashboard", label: "Dashboard" }] : MENU;

  return (
    <>
      <header className="sticky top-0 z-40 border-b-2 border-slate-900 bg-[#f6faf8]">
        <div className="mx-auto flex h-16 max-w-[1180px] items-center gap-5 px-5">
          <NavLink to="/" className="shrink-0" aria-label="CodeLearn">
            <img src="/logo.png" alt="CodeLearn Logo" className="h-6 w-auto" />
          </NavLink>

          <nav className="no-scrollbar ml-auto flex min-w-0 items-center gap-2 overflow-x-auto py-1" aria-label="Menu utama">
            {menu.map((m) => (
              <NavLink
                key={m.to}
                to={m.to}
                end={m.end}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-md border-2 border-slate-900 px-3 py-1.5 text-sm font-medium transition-colors ${
                    isActive ? "bg-[#0fb874] shadow-sm" : "bg-white hover:bg-[#d9f7ea]"
                  }`
                }
              >
                {m.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {right}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  className="h-9 w-9 overflow-hidden rounded-full border-2 border-slate-900"
                  title="Akun"
                >
                  <Avatar style={avatarStyle} url={avatarUrl} size={32} />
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
                className="whitespace-nowrap rounded-md border-2 border-slate-900 bg-green-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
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
