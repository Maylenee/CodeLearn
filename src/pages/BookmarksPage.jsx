import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import AccountLayout from "../components/AccountLayout.jsx";
import { TrackIcon } from "../components/icons.jsx";
import { Trash2 } from "lucide-react";

import { fetchBookmarks } from "../api.js";

function BookmarkOutlineIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-14 h-14 text-slate-300"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
    >
      <path d="M6 3h12v18l-6-4-6 4V3z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function BookmarksPage() {
  const [userId] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("codelearn_user") || "null")?.id || null;
    } catch {
      return null;
    }
  });
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const remove = async (b) => {
    const prev = bookmarks;
    setBookmarks((list) => list.filter((x) => x.id !== b.id));
    setError("");
    try {
      const q = new URLSearchParams({ userId });
      if (b.lessonId) q.set("lessonId", b.lessonId);
      else if (b.trackId) q.set("trackId", b.trackId);
      const res = await fetch(`/api/dashboard/bookmarks?${q.toString()}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
    } catch {
      setBookmarks(prev);
      setError("Bookmark gagal dihapus. Coba lagi.");
    }
  };

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }
    let alive = true;
    fetchBookmarks(userId)
      .then((d) => alive && setBookmarks(d.bookmarks || []))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [userId]);

  return (
    <AccountLayout active="Bookmarks">
      <div>
        <div className="bg-white rounded-lg border border-slate-200 p-6 flex items-center justify-between mb-4">
          <div>
            <h1 className="text-[22px] font-bold text-slate-900 mb-1">Bookmarks</h1>
            <p className="text-[14px] text-slate-600">
              Access your favorite CodeLearn learning resources in one place.
            </p>
          </div>
        </div>

        {error && (
          <p role="alert" className="mb-3 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-[13px] text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <div className="bg-white rounded-lg border border-slate-200 py-20 flex items-center justify-center text-slate-400">
            Loading…
          </div>
        ) : bookmarks.length === 0 ? (
          <div className="bg-white rounded-lg border border-slate-200 py-20 flex flex-col items-center justify-center text-center">
            <BookmarkOutlineIcon />
            <p className="text-[18px] font-semibold text-slate-800 mt-4">No bookmarks found</p>
            <p className="text-[14px] text-slate-500 mt-1">
              Click the bookmark icon in tutorials to save your favorite tutorials.{" "}
              <Link to="/" className="text-green-600 underline font-medium">
                Start learning by clicking here!
              </Link>
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-slate-200 divide-y divide-slate-100">
            {bookmarks.map((b) => (
              <div key={b.id} className="flex items-center gap-4 px-4 py-3">
                <TrackIcon slug={b.trackSlug} name={b.trackName} color={b.color} size={40} className="shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] text-slate-400">{b.trackName || "Resource"}{b.createdAt ? ` · ${new Date(b.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}` : ""}</p>
                  <p className="text-[15px] font-semibold text-slate-900 truncate">{b.title}</p>
                </div>
                {(b.url || b.trackSlug) && (
                  <Link
                    to={b.url || `/learn/${b.trackSlug}`}
                    className="text-green-600 text-[13px] font-semibold hover:underline whitespace-nowrap"
                  >
                    Open
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => remove(b)}
                  aria-label={`Hapus bookmark ${b.title}`}
                  title="Hapus bookmark"
                  className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AccountLayout>
  );
}
