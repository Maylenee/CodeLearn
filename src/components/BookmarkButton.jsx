import { useCallback, useEffect, useRef, useState } from "react";
import { Bookmark } from "lucide-react";
import { openSignIn, useCurrentUser } from "../auth.js";
import { fetchBookmarks, postJson } from "../api.js";

async function removeBookmark({ userId, lessonId, trackId }) {
  const q = new URLSearchParams({ userId });
  if (lessonId) q.set("lessonId", lessonId);
  else if (trackId) q.set("trackId", trackId);
  const res = await fetch(`/api/dashboard/bookmarks?${q.toString()}`, { method: "DELETE" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Gagal menghapus bookmark.");
  return data;
}

// Bookmark milik satu "target": sebuah lesson (lessonId) atau seluruh track
// (hanya trackId). Dicocokkan persis supaya bookmark lesson tidak ikut
// menyalakan ikon bookmark halaman track, dan sebaliknya.
function matches(b, { trackId, lessonId }) {
  if (lessonId) return b.lessonId === lessonId;
  return !b.lessonId && b.trackId === trackId;
}

/**
 * Tombol bookmark yang dipakai di halaman track dan halaman lesson.
 *
 * - Belum login  -> membuka modal masuk (bukan alert()).
 * - Toggle bersifat optimistis: ikon langsung berubah, lalu dikembalikan
 *   bila server menolak, dengan pesan singkat di bawah tombol.
 * - Status awal dibaca dari server, jadi tetap benar setelah refresh.
 */
export default function BookmarkButton({ trackId, lessonId = null, title, url, className = "" }) {
  const user = useCurrentUser();
  const userId = user?.id || null;
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef(null);

  const ready = Boolean(trackId || lessonId);

  useEffect(() => {
    setSaved(false);
    if (!userId || !ready) return;
    let alive = true;
    fetchBookmarks(userId)
      .then((d) => {
        if (alive) setSaved((d.bookmarks || []).some((b) => matches(b, { trackId, lessonId })));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [userId, trackId, lessonId, ready]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const flash = (msg) => {
    setError(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setError(""), 3500);
  };

  const toggle = useCallback(async () => {
    if (!userId) {
      openSignIn();
      return;
    }
    if (busy || !ready) return;
    const next = !saved;
    setSaved(next);
    setBusy(true);
    try {
      if (next) {
        await postJson("/api/dashboard/bookmarks", { userId, trackId, lessonId, title, url });
      } else {
        await removeBookmark({ userId, trackId, lessonId });
      }
    } catch (e) {
      setSaved(!next);
      flash(e.message || "Bookmark gagal disimpan.");
    } finally {
      setBusy(false);
    }
  }, [userId, busy, ready, saved, trackId, lessonId, title, url]);

  const label = !userId
    ? "Masuk untuk menyimpan bookmark"
    : saved
      ? "Hapus dari bookmark"
      : "Simpan ke bookmark";

  return (
    <div className={`relative shrink-0 ${className}`}>
      <button
        type="button"
        onClick={toggle}
        disabled={!ready}
        aria-pressed={saved}
        aria-label={label}
        title={label}
        className="rounded-md p-2 transition-colors hover:bg-slate-100 disabled:opacity-40"
      >
        <Bookmark
          size={22}
          className={saved ? "fill-emerald-600 text-emerald-600" : "text-slate-400"}
        />
      </button>
      {error && (
        <p
          role="alert"
          className="absolute right-0 top-full z-10 mt-1 w-52 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 shadow-md"
        >
          {error}
        </p>
      )}
    </div>
  );
}
