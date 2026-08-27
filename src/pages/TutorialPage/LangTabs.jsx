import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

// Tab topic di bawah navbar diambil LANGSUNG dari database (/api/learn),
// jadi otomatis mengikuti Learn Home (track baru seperti Sass, Git, Django,
// dst ikut muncul tanpa ubah kode). Tanpa fallback daftar statis — bila DB
// belum ter-load, tampilkan placeholder "Memuat…", bukan tab dummy.
export default function LangTabs() {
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
    <div className="no-scrollbar bg-[#1a2233] border-b border-slate-200 overflow-x-auto sticky top-14 z-30">
      <div className="flex text-xs font-semibold text-slate-300 whitespace-nowrap">
        {!dbTabs && <span className="px-4 py-2.5 text-slate-500">Memuat…</span>}
        {dbTabs &&
          dbTabs.map((t) => (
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
