import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

// Tab topic di bawah navbar diambil langsung dari database (/api/learn),
// jadi otomatis mengikuti Learn Home (track baru seperti Sass, Git, Django,
// dst ikut muncul tanpa ubah kode). Fallback ke props `tabs` bila DB gagal.
export default function LangTabs({ tabs = [] }) {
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

  // Sumber tab final: DB kalau ada, kalau tidak pakai daftar statis lama.
  const items = dbTabs
    ? dbTabs
    : tabs.map((t) => ({ label: t, slug: null }));

  function slugOf(item) {
    if (item.slug) return item.slug;
    return String(item.label)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  return (
    <div className="no-scrollbar bg-[#1a2233] border-b border-slate-200 overflow-x-auto sticky top-14 z-30">
      <div className="flex text-xs font-semibold text-slate-300 whitespace-nowrap">
        {!dbTabs &&
          items.map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => navigate(`/learn/${slugOf(t)}`)}
              className={`px-4 py-2.5 ${slugOf(t) === slug ? "bg-[#0f1420] text-white" : "hover:bg-white/5"}`}
            >
              {t.label}
            </button>
          ))}
        {dbTabs &&
          items.map((t) => (
            <button
              key={t.slug}
              type="button"
              onClick={() => navigate(`/learn/${t.slug}`)}
              className={`px-4 py-2.5 ${
                t.slug === slug ? "bg-[#0f1420] text-white" : "hover:bg-white/5"
              }`}
            >
              {t.label}
            </button>
          ))}
      </div>
    </div>
  );
}
