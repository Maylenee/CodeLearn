import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import TopicsModal from "../TopicsModal";
import MainCard from "../TopicsModal/MainCard";
import CertifyCard from "../TopicsModal/CertifyCard";
import { TrackIcon } from "../common/TrackIcon";
import { Avatar } from "../avatar/Avatar";
import SignInModal from "../SignInModal";
import SignUpModal from "../SignUpModal";
import AccountDropdownModal from "../AccountDropdownModal";
import { broadcastAuth, OPEN_SIGNIN_EVENT, AUTH_EVENT } from "../../auth";
import Logo from "../Logo";

const TOPIC_SLUG_MAP = {
  HTML: "html",
  CSS: "css",
  JAVASCRIPT: "javascript",
  SQL: "sql",
  PYTHON: "python",
  JAVA: "java",
  PHP: "php",
  C: "c",
  "C++": "cpp",
  "C#": "c-sharp",
  "W3.CSS": "w3-css",
  BOOTSTRAP: "bootstrap",
  REACT: "react",
  MYSQL: "mysql",
  JQUERY: "jquery",
  EXCEL: "excel",
  XML: "xml",
};

function topicSlug(label) {
  const key = String(label || "")
    .trim()
    .toUpperCase();
  if (TOPIC_SLUG_MAP[key]) return TOPIC_SLUG_MAP[key];
  return String(label || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const NAV_MODALS = {
  Tutorials: {
    title: "Tutorial",
    sectionLabel: "ALL TUTORIALS:",
    mainCard: (topic) => ({
      heading: `${topic} Tutorial`,
      subtitle: `Learn ${topic} with our tutorial. Free, and easy to follow`,
      buttonText: `Learn ${topic}`,
    }),
  },
  References: {
    title: "References",
    sectionLabel: (
      <span className="flex items-center gap-2">
        <Logo className="h-4 w-auto" /> REFERENCES:
      </span>
    ),
    mainCard: (topic) => ({
      heading: `${topic} References`,
      subtitle: `Complete for ${topic}`,
      buttonText: `Get ${topic} Reference`,
    }),
  },
  Exercises: {
    title: "Exercises",
    sectionLabel: "ALL EXERCISES:",
    mainCard: (topic) => ({
      heading: `${topic} Exercises`,
      subtitle: `Practice ${topic} with our exercises. Free, and easy to follow`,
      buttonText: `Practice ${topic}`,
    }),
  },
  Certificates: {
    title: "Certificates",
    sectionLabel: (
      <span className="flex items-center gap-2">
        <Logo className="h-4 w-auto" /> CERTIFICATES:
      </span>
    ),
    mainCard: (topic) => ({
      heading: `${topic} Certificate`,
      subtitle: `Get certified for ${topic}. Includes a professional study kit`,
      buttonText: `Get ${topic} Certified`,
    }),
  },
};

export default function Navbar({
  links = [],
  right,
  containerClassName = "px-6 h-16",
  logoClassName = "h-5 w-auto",
  navClassName = "hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600",
  activeTopic,
  activeRight,
}) {
  const [activeNav, setActiveNav] = useState(null);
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

  const handleNavClick = (label) => {
    if (NAV_MODALS[label]) setActiveNav(label);
  };

  // Daftar topic dari database (/api/learn) supaya dropdown selalu lengkap.
  const [dbTracks, setDbTracks] = useState(null);
  useEffect(() => {
    let ok = true;
    fetch("/api/learn")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => {
        if (ok) setDbTracks(d.tracks || []);
      })
      .catch(() => {});
    return () => {
      ok = false;
    };
  }, []);

  // Item dropdown: SELALU dari database (/api/learn). Tanpa fallback dummy —
  // bila DB belum ter-load, kembalikan array kosong (modal menampilkan
  // state loading), bukan daftar statis.
  const itemsForModal = (label) => {
    if (!dbTracks || !dbTracks.length) return [];
    return dbTracks.map((t) => ({
      name: t.name,
      slug: t.slug,
      desc: t.tagline || "",
      icon: <TrackIcon slug={t.slug} name={t.name} color={t.color} size={36} />,
    }));
  };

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

  const modal = activeNav ? NAV_MODALS[activeNav] : null;

  // Tujuan redirect tiap topic mengikuti jenis menu nav-nya, sama dengan
  // yang ada di sidebar: Tutorials -> tutorial, References -> halaman
  // reference, Exercises -> halaman exercises.
  const destFor = (navLabel, slug) => {
    if (navLabel === "References") return `/learn/${slug}/reference`;
    if (navLabel === "Exercises") return `/learn/${slug}/exercises`;
    if (navLabel === "Certificates") return `/learn/${slug}`;
    return `/learn/${slug}`;
  };

  const renderRight = () => {
    const signInActive = activeRight === "Sign In";
    return (
      <div className="flex items-center gap-4">
        {right
          ? React.Children.map(right, (child) => {
              if (!React.isValidElement(child)) return child;
              const childLabel = child.props.children;
              // Abaikan tombol "Sign In" dari page — Navbar render sendiri
              // agar modal konsisten di semua halaman.
              if (childLabel === "Sign In") return null;
              const isActive = activeRight && childLabel === activeRight;
              const baseClass = child.props.className || "";
              const activeClass = isActive ? "bg-emerald-600 text-white" : "";
              return React.cloneElement(child, {
                className: `${baseClass} ${activeClass}`.trim(),
              });
            })
          : null}
        {user ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setAccountOpen((v) => !v)}
              className="w-9 h-9 rounded-full overflow-hidden hover:opacity-90"
              title="Account"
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
            className={`bg-emerald-500 text-white font-semibold px-4 py-1.5 rounded hover:bg-emerald-600 ${
              signInActive ? "bg-emerald-600" : ""
            }`}
          >
            Sign In
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      <header className="border-b border-slate-200 sticky top-0 z-40 bg-white">
        <div className={`flex items-center justify-between ${containerClassName}`}>
          <div className="flex items-center gap-8">
            <Logo className={logoClassName} />
            <nav className={navClassName}>
              {links.map((l) => (
                <span
                  key={l}
                  onClick={() => handleNavClick(l)}
                  className="flex items-center gap-1 hover:text-[#1a2233] cursor-pointer"
                >
                  {l}
                  <ChevronDown size={14} />
                </span>
              ))}
            </nav>
          </div>
          {renderRight()}
        </div>
      </header>

      {modal ? (
        <TopicsModal
          title={activeTopic ? `${activeTopic} ${modal.title}` : modal.title}
          sectionLabel={modal.sectionLabel}
          items={itemsForModal(activeNav).map((item) => ({
            ...item,
            href: destFor(activeNav, item.slug || topicSlug(item.name)),
          }))}
          activeName={activeTopic}
          hero={
            <>
              {activeTopic ? (
                <MainCard
                  topic={activeTopic}
                  href={destFor(activeNav, topicSlug(activeTopic))}
                  onClose={() => setActiveNav(null)}
                  {...modal.mainCard(activeTopic)}
                />
              ) : null}
              <CertifyCard />
            </>
          }
          onClose={() => setActiveNav(null)}
        />
      ) : null}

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
