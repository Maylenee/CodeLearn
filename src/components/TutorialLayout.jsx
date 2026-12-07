import { useEffect, useState, useMemo } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";

// Tab topic di bawah navbar diambil LANGSUNG dari database (/api/learn),
// jadi otomatis mengikuti Learn Home (track baru seperti Sass, Git, Django,
// dst ikut muncul tanpa ubah kode). Tanpa fallback daftar statis — bila DB
// belum ter-load, tampilkan placeholder "Memuat…", bukan tab dummy.
export function LangTabs() {
  const { slug = "html" } = useParams();
  const navigate = useNavigate();
  const [dbTabs, setDbTabs] = useState(null);

  useEffect(() => {
    let ok = true;
    fetch("/api/learn")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => {
        if (ok && Array.isArray(d.tracks)) {
          setDbTabs(d.tracks.map((t) => ({ label: t.name, slug: t.slug })));
        }
      })
      .catch(() => {});
    return () => {
      ok = false;
    };
  }, []);

  return (
    <div className="no-scrollbar sticky top-16 z-30 overflow-x-auto border-b border-slate-200 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1180px] gap-2 whitespace-nowrap px-5 py-2 text-xs font-semibold">
        {!dbTabs && <span className="py-1 text-slate-500">Memuat…</span>}
        {dbTabs &&
          dbTabs.map((t) => (
            <button
              key={t.slug}
              type="button"
              onClick={() => navigate(`/learn/${t.slug}`)}
              className={`rounded-full border px-3 py-1 transition-colors ${
                t.slug === slug ? "bg-[#1a1d1a] text-white" : "bg-white hover:bg-[#d7ebe0]"
              }`}
            >
              {t.label}
            </button>
          ))}
      </div>
    </div>
  );
}

export function TutorialFooter({ className = "mt-16" }) {
  return (
    <footer className={`${className} border-t border-slate-200 bg-slate-100/60`}>
      <div className="mx-auto grid max-w-[1180px] gap-8 px-5 py-10 text-sm md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Link to="/" aria-label="CodeLearn">
            <img src="/logo.png" alt="CodeLearn Logo" className="h-6 w-auto" />
          </Link>
          <p className="mt-3 max-w-xs leading-relaxed text-slate-600">
            Belajar coding lewat praktik langsung: materi ringkas, editor, latihan, dan kuis.
          </p>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Belajar</p>
          <div className="flex flex-col gap-2 text-slate-700">
            <Link to="/" className="hover:text-green-700">Jalur belajar</Link>
            <Link to="/playground" className="hover:text-green-700">Playground</Link>
          </div>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Akun</p>
          <div className="flex flex-col gap-2 text-slate-700">
            <Link to="/dashboard" className="hover:text-green-700">Dashboard</Link>
            <Link to="/dashboard/progress" className="hover:text-green-700">Progres saya</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} CodeLearn
      </div>
    </footer>
  );
}

function LoadingRow() {
  return (
    <div className="px-4 py-2">
      <div className="h-3 w-3/4 bg-slate-100 rounded animate-pulse" />
    </div>
  );
}

function SidebarItem({ item, activeLabel }) {
  const active = item.active || item.label === activeLabel;
  const cls = `flex items-center justify-between py-2 pr-4 pl-3 text-sm cursor-pointer border-l-2 ${
    active
      ? "border-green-600 bg-green-50 font-semibold text-green-800"
      : "border-transparent text-slate-700 hover:bg-slate-100"
  }`;
  const chevron = item.hasChildren && <ChevronDown size={14} className="text-slate-400" />;

  if (item.link) {
    return (
      <Link to={item.link} className={cls}>
        <span>{item.label}</span>
        {chevron}
      </Link>
    );
  }

  return (
    <div className={cls}>
      <span>{item.label}</span>
      {chevron}
    </div>
  );
}

export function TutorialSidebar({
  items,
  title = "HTML TUTORIAL",
  activeLabel,
  loading,
  collapsible,
}) {
  const groups = useMemo(
    () => items.filter((i) => i.type === "group").map((i) => i.label),
    [items]
  );
  const titleMatch = (label) => title && label && label.toLowerCase() === title.toLowerCase();
  const [closed, setClosed] = useState(() => new Set());

  useEffect(() => {
    if (!collapsible) return;
    let activeGroup = "";
    for (const item of items) {
      if (item.type === "group") activeGroup = item.label;
      else if (item.active || (activeLabel && item.label === activeLabel)) break;
    }
    setClosed(new Set(groups.filter((g) => g !== activeGroup)));
  }, [collapsible, activeLabel, items, groups]);

  const toggle = (label) =>
    setClosed((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });

  let currentGroup = "";
  const visibleItems = items.filter((item) => {
    if (item.type === "group") {
      if (titleMatch(item.label)) return false;
      currentGroup = item.label;
      return true;
    }
    return !closed.has(currentGroup);
  });

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      {!loading && (
        <p className="px-4 py-3 text-xs font-bold text-slate-400 tracking-wide bg-slate-100 border-b border-slate-200">
          {title}
        </p>
      )}
      <div className="no-scrollbar max-h-[calc(100vh-14rem)] overflow-y-auto">
        {loading
          ? Array.from({ length: 9 }).map((_, i) => <LoadingRow key={i} />)
          : visibleItems.map((item) =>
              item.type === "group" ? (
                <button
                  key={`group-${item.label}`}
                  type="button"
                  onClick={() => (collapsible ? toggle(item.label) : null)}
                  aria-expanded={!closed.has(item.label)}
                  className={`w-full flex items-center justify-between px-4 py-2 text-xs font-bold tracking-wide text-slate-500 bg-slate-50 text-left ${
                    collapsible ? "cursor-pointer hover:bg-slate-100" : "cursor-default"
                  }`}
                >
                  <span>{item.label}</span>
                  {collapsible && (
                    <ChevronDown
                      size={14}
                      className={`text-slate-400 transition-transform ${
                        closed.has(item.label) ? "-rotate-90" : ""
                      }`}
                    />
                  )}
                </button>
              ) : (
                <SidebarItem
                  key={`${item.type || "item"}-${item.label}`}
                  item={item}
                  activeLabel={activeLabel}
                />
              )
            )}
      </div>
    </div>
  );
}

